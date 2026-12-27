import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { getClientStateDir } from '../client-state.js';
import type { CliAuthConfig } from './auth.js';
import type {
  ListModelsResponse as ServerModelsResponse,
  ModelLock,
  ServerModelInfo,
  ModelComparison,
} from './contracts.js';
import {
  REQUEST_TIMEOUT_MS,
  ServerApiError,
  createTraceContext,
  failureCode,
  failureMessage,
  normalizeServerUrl,
  readJsonResponse,
  retryTransient,
  type RetryBudget,
} from './http.js';

export type { ServerModelInfo, ServerModelsResponse };

export interface CachedServerModels extends ServerModelsResponse {
  serverUrl: string;
  selectedModelId: number;
  updatedAt: string;
}

function sanitizeModelInfo(raw: unknown): ServerModelInfo | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const value = raw as Record<string, unknown>;
  const id = Number(value.id);
  const label = String(value.label ?? '').trim();
  const costRating = Number(value.costRating);
  const description = String(value.description ?? '').trim();
  if (!Number.isInteger(id) || id <= 0 || !label || !isCostRating(costRating)) {
    return null;
  }
  const locked = isModelLock(value.locked) ? value.locked : undefined;
  const comparison = sanitizeComparison(value.comparison);
  return {
    id,
    label,
    costRating,
    description,
    ...(locked ? { locked } : {}),
    ...(value.auto === true ? { auto: true as const } : {}),
    ...(comparison ? { comparison } : {}),
  };
}

function isModelLock(value: unknown): value is ModelLock {
  return value === 'plan' || value === 'auto-only';
}

function sanitizeComparison(raw: unknown): ModelComparison | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const value = raw as Record<string, unknown>;
  if ((value.intelligenceScore !== null &&
      (typeof value.intelligenceScore !== 'number' || !Number.isFinite(value.intelligenceScore) ||
        value.intelligenceScore < 0 || value.intelligenceScore > 100)) ||
      typeof value.responseTimeMs !== 'number' || !Number.isFinite(value.responseTimeMs) ||
      value.responseTimeMs <= 0 || typeof value.benchmarkLabel !== 'string' ||
      typeof value.benchmarkUrl !== 'string' || !/^https?:\/\//.test(value.benchmarkUrl) ||
      (value.evaluationNote !== null && typeof value.evaluationNote !== 'string') ||
      typeof value.updatedAt !== 'string' || !Number.isFinite(Date.parse(value.updatedAt)))
    return undefined;
  return {
    intelligenceScore: value.intelligenceScore,
    benchmarkLabel: value.benchmarkLabel,
    benchmarkUrl: value.benchmarkUrl,
    evaluationNote: value.evaluationNote,
    responseTimeMs: value.responseTimeMs,
    updatedAt: value.updatedAt,
  };
}

function isCostRating(value: number): value is 1 | 2 | 3 {
  return Number.isInteger(value) && value >= 1 && value <= 3;
}

export function getModelsCachePath(
  env: NodeJS.ProcessEnv = process.env,
): string {
  return path.join(getClientStateDir(env), 'models.json');
}

export function readCachedServerModels(
  env: NodeJS.ProcessEnv = process.env,
): CachedServerModels | null {
  const filePath = getModelsCachePath(env);
  if (!existsSync(filePath)) return null;
  try {
    const parsed = JSON.parse(readFileSync(filePath, 'utf8')) as Partial<CachedServerModels>;
    const serverUrl = String(parsed.serverUrl ?? '').trim();
    const selectedModelId = Number(parsed.selectedModelId);
    const models = Array.isArray(parsed.models)
      ? (parsed.models.map(sanitizeModelInfo).filter(Boolean) as ServerModelInfo[])
      : [];
    if (
      !serverUrl ||
      !Number.isInteger(selectedModelId) ||
      selectedModelId <= 0 ||
      models.length === 0
    ) {
      return null;
    }
    return {
      serverUrl,
      selectedModelId,
      models,
      updatedAt: String(parsed.updatedAt ?? ''),
    };
  } catch {
    return null;
  }
}





export function selectCacheForServer(
  cached: CachedServerModels | null,
  serverUrl: string,
): CachedServerModels | null {
  if (!cached) return null;
  return cached.serverUrl === normalizeServerUrl(serverUrl) ? cached : null;
}

export function writeCachedServerModels(
  cache: CachedServerModels,
  env: NodeJS.ProcessEnv = process.env,
): void {
  const filePath = getModelsCachePath(env);
  mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 });





  const tempPath = `${filePath}.${process.pid}.tmp`;
  try {
    writeFileSync(tempPath, `${JSON.stringify(cache, null, 2)}\n`, {
      encoding: 'utf8',
      mode: 0o600,
    });
    renameSync(tempPath, filePath);
  } catch (error) {
    rmSync(tempPath, { force: true });
    throw error;
  }
}

export async function fetchServerModels({
  config,
  fetchImpl = globalThis.fetch,
  budget = {},
  signal,
}: {
  config: CliAuthConfig;
  fetchImpl?: typeof fetch;
  budget?: RetryBudget;
  signal?: AbortSignal;
}): Promise<ServerModelsResponse> {
  const { timeoutMs = REQUEST_TIMEOUT_MS, ...ladder } = budget;
  return retryTransient(async () => {
    const trace = createTraceContext();
    const timeout = AbortSignal.timeout(timeoutMs);
    const response = await fetchImpl(
      `${normalizeServerUrl(config.serverUrl)}/v1/models`,
      {
        headers: {
          authorization: `Bearer ${config.token}`,
          ...trace.headers,
        },
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      },
    );
    const data = (await readJsonResponse(response)) as ServerModelsResponse | any;
    if (!response.ok) {
      throw new ServerApiError(
        failureMessage(data, response.status),
        response.status,
        trace.traceId,
        failureCode(data),
      );
    }
    const models = Array.isArray(data?.models)
      ? (data.models.map(sanitizeModelInfo).filter(Boolean) as ServerModelInfo[])
      : [];
    if (models.length === 0) {
      throw new Error('Server returned an invalid model list.');
    }
    return { models: models.map((model) => {
      const comparison = sanitizeComparison(data?.comparisons?.[model.id]);
      return comparison ? { ...model, comparison } : model;
    }) };
  }, { ...ladder, signal });
}

function modelDisplayName(label: string): string {
  return label.replace(/\s*\([^)]*\)\s*$/, '');
}

export function autoOptionLabel(label: string): string {
  return /^Auto \((.+)\)$/.exec(label)?.[1] ?? label;
}

export function lockedModelName(model: Pick<ServerModelInfo, 'label' | 'auto'>): string {
  return model.auto ? model.label : modelDisplayName(model.label);
}

export function modelLockMessage(model: Pick<ServerModelInfo, 'label' | 'locked' | 'auto'>): string {
  const name = lockedModelName(model);
  if (model.locked === 'auto-only') {
    return `Only Auto options run until your plan renews. Pick one of them instead of ${name}.`;
  }
  return `${name} needs a paid plan.`;
}

export function resolveRunModel(value: string, serverModels: ServerModelsResponse): number {
  const name = value.toLowerCase();
  const matches = /^\d+$/.test(value)
    ? serverModels.models.filter((model) => model.id === Number(value))
    : serverModels.models.filter((model) =>
        model.label.toLowerCase() === name ||
        (model.auto ? autoOptionLabel(model.label) : modelDisplayName(model.label)).toLowerCase() === name,
      );
  if (matches.length > 1) throw new Error(`Model "${value}" matches multiple models. Use its numeric ID.`);
  const model = matches[0];
  if (!model) throw new Error(`Unknown model "${value}". Use a public model ID or name from /model.`);
  if (model.locked) throw new Error(modelLockMessage(model));
  return model.id;
}

export function selectServerModel({
  requestedModelId,
  cached,
  serverModels,
}: {
  requestedModelId?: number | null;
  cached?: CachedServerModels | null;
  serverModels: ServerModelsResponse;
}): number {
  const supportedIds = new Set(serverModels.models.map((model) => model.id));
  const requested = requestedModelId == null ? null : Number(requestedModelId);
  if (requested != null) {
    if (supportedIds.has(requested)) {
      return requested;
    }
    throw new Error(`Server does not support model "${requested}".`);
  }
  const unlockedIds = new Set(
    serverModels.models.filter((model) => !model.locked).map((model) => model.id),
  );
  const firstUnlocked = serverModels.models.find((model) => !model.locked)?.id;
  for (const candidate of [cached?.selectedModelId, serverModels.models[0]?.id, firstUnlocked]) {
    const id = Number(candidate);
    if (Number.isInteger(id) && unlockedIds.has(id)) {
      return id;
    }
  }
  for (const candidate of [cached?.selectedModelId, serverModels.models[0]?.id]) {
    const id = Number(candidate);
    if (Number.isInteger(id) && supportedIds.has(id)) {
      return id;
    }
  }
  throw new Error('Server did not advertise a usable model.');
}

export function validateServerModel(
  modelId: string | number,
  serverModels: ServerModelsResponse,
): number {
  const requested = Number(modelId);
  if (!Number.isInteger(requested) || requested <= 0) {
    throw new Error('Model id is required.');
  }
  if (!serverModels.models.some((model) => model.id === requested)) {
    throw new Error(`Server does not support model "${requested}".`);
  }
  return requested;
}

export interface ResumedSessionModel {
  modelId: number;
  fellBack: boolean;
  planLocked?: true;
}

export function resolveResumedSessionModel(
  storedModelId: number,
  serverModels: ServerModelsResponse,
): ResumedSessionModel {
  const stored = serverModels.models.find((model) => model.id === storedModelId);
  const unlockedId = serverModels.models.find((model) => !model.locked)?.id;
  if (stored && (stored.locked !== 'plan' || unlockedId == null)) {
    return { modelId: storedModelId, fellBack: false };
  }
  if (stored) return { modelId: unlockedId!, fellBack: true, planLocked: true };
  const fallbackId = serverModels.models[0]?.id;
  return {
    modelId: fallbackId ?? storedModelId,
    fellBack: fallbackId != null,
  };
}

export function updateSelectedModelCache({
  config,
  selectedModelId,
  serverModels,
  env = process.env,
}: {
  config: CliAuthConfig;
  selectedModelId: number;
  serverModels: ServerModelsResponse;
  env?: NodeJS.ProcessEnv;
}): void {
  writeCachedServerModels(
    {
      serverUrl: normalizeServerUrl(config.serverUrl),
      selectedModelId,
      models: serverModels.models,
      updatedAt: new Date().toISOString(),
    },
    env,
  );
}

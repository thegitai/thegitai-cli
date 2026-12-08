import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { getClientStateDir } from './client-state.js';
import { getSessionProjectKey } from './project-key.js';
import {
  findStoredImageByContent,
  pruneSessionImages,
  readSessionImage,
  sweepOrphanSessionImages,
} from './core/session-image-store.js';
import { sweepGeneratedImages } from './tools/save-generated-image.js';
import { normalizeAssistantEditJournal } from './edit-journal.js';
import { createSessionGrants } from './permissions.js';
import {
  cloneSessionSafetyState,
  createSessionSafetyState,
  mergeLocalSessionSafetyState,
  normalizeSessionSafetyState,
} from './session-safety.js';
import type { SessionState } from './session.js';
import type {
  ClientSessionSnapshot,
  ClientSessionStateSnapshot,
  SessionMetadata,
} from './api/contracts.js';
import type { ChatMessage } from './types.js';
import { singleLinePreview } from './utils.js';
import { gitAvailable } from './git-available.js';

const SESSION_STORE_VERSION = 1;
export const MAX_RECENT_SESSIONS = 50;

export type { ClientSessionSnapshot, SessionMetadata };
export { getSessionProjectKey };

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value ?? null));
}

function normalizeIsoDate(value: unknown): string {
  const text = typeof value === 'string' ? value : '';
  const time = Date.parse(text);
  return Number.isFinite(time) ? new Date(time).toISOString() : new Date().toISOString();
}

function normalizeSessionName(name: unknown): string | null {
  const text = String(name ?? '').trim();
  if (!text) return null;
  if (text.length > 120) {
    throw new Error('Session name must be 120 characters or fewer.');
  }
  if (/[\r\n\t]/.test(text)) {
    throw new Error('Session name cannot contain control whitespace.');
  }
  return text;
}

function sanitizeOpaqueState(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }
  return cloneJson(value as Record<string, unknown>);
}

function sanitizeClientState(value: unknown): ClientSessionStateSnapshot {
  const raw = value && typeof value === 'object' ? (value as any) : {};
  return {
    editCounter: Math.max(
      0,
      Number.parseInt(String(raw.editCounter ?? 0), 10) || 0,
    ),
    editJournal: normalizeAssistantEditJournal(raw.editJournal),
    stickyFilePaths: Array.isArray(raw.stickyFilePaths)
      ? raw.stickyFilePaths.map((item: unknown) => String(item ?? '')).filter(Boolean)
      : [],
    safety: normalizeSessionSafetyState(raw.safety),
  };
}

function safeSessionFileName(id: string): string {
  const normalized = String(id ?? '').trim();
  if (!/^[a-zA-Z0-9_-]+$/.test(normalized)) {
    throw new Error(`Invalid session id "${id}".`);
  }
  return `${normalized}.json`;
}

function getSessionBaseDir(env: NodeJS.ProcessEnv = process.env): string {
  return getClientStateDir(env);
}

function getSessionProjectDir(
  rootDir: string,
  env: NodeJS.ProcessEnv = process.env,
): string {
  return path.join(
    getSessionBaseDir(env),
    'sessions',
    'projects',
    getSessionProjectKey(rootDir),
  );
}

function getSessionPath(
  rootDir: string,
  sessionId: string,
  env: NodeJS.ProcessEnv = process.env,
): string {
  return path.join(getSessionProjectDir(rootDir, env), safeSessionFileName(sessionId));
}

function listSessionFiles(
  rootDir: string,
  env: NodeJS.ProcessEnv = process.env,
): string[] {
  const dir = getSessionProjectDir(rootDir, env);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .map((name) => path.join(dir, name));
}

function normalizeBranch(value: unknown): string | null {
  const text = String(value ?? '')
    .replace(/[\r\n\t]/g, ' ')
    .trim();
  return text ? text.slice(0, 120) : null;
}






















function dehydrateHistoryImages(history: ChatMessage[]): ChatMessage[] {
  return history.map((entry) => ({
    ...entry,
    parts: (entry.parts ?? []).map((part: any) => {
      if (!part?.inlineData?.data) return part;





      const cachePath =
        part.imageCachePath ?? findStoredImageByContent(part.inlineData.data);
      if (!cachePath) return part;
      return {
        imageRef: { cachePath, mimeType: part.inlineData.mimeType },
        text: '[image stored in this session]',
      };
    }),
  }));
}







function rehydrateHistoryImages(history: ChatMessage[]): ChatMessage[] {
  return history.map((entry) => ({
    ...entry,
    parts: (entry.parts ?? []).map((part: any) => {
      const ref = part?.imageRef;
      if (!ref?.cachePath) return part;
      const stored = readSessionImage(String(ref.cachePath));
      if (!stored) return { text: part.text ?? '[image no longer available]' };
      return {
        inlineData: { mimeType: stored.mimeType, data: stored.base64Data },
        imageCachePath: ref.cachePath,
      };
    }),
  }));
}

function normalizeHistory(value: unknown): ChatMessage[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (entry) =>
      entry &&
      typeof entry === 'object' &&
      typeof (entry as any).role === 'string' &&
      Array.isArray((entry as any).parts),
  ) as ChatMessage[];
}

function normalizeSnapshot(raw: any, rootDir: string): ClientSessionSnapshot {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Session file is not valid JSON object data.');
  }
  if (raw.version !== SESSION_STORE_VERSION) {
    throw new Error(`Unsupported session file version "${raw.version}".`);
  }
  const id = String(raw.id ?? '').trim();
  safeSessionFileName(id);
  const modelId = Number(raw.modelId);
  if (!Number.isInteger(modelId) || modelId <= 0) {
    throw new Error(`Session "${id}" is missing modelId.`);
  }
  return {
    version: SESSION_STORE_VERSION,
    id,
    name: normalizeSessionName(raw.name ?? null),
    rootDir: path.resolve(rootDir),
    projectKey: getSessionProjectKey(rootDir),
    createdAt: normalizeIsoDate(raw.createdAt),
    updatedAt: normalizeIsoDate(raw.updatedAt),
    modelId,
    branch: normalizeBranch(raw.branch),
    lastPromptAt: raw.lastPromptAt ? normalizeIsoDate(raw.lastPromptAt) : null,
    history: cloneJson(normalizeHistory(raw.history)),
    clientState: sanitizeClientState(raw.clientState),
    serverState: sanitizeOpaqueState(raw.serverState),
  };
}

function loadSnapshotFile(filePath: string, rootDir: string): ClientSessionSnapshot {
  return normalizeSnapshot(JSON.parse(readFileSync(filePath, 'utf-8')), rootDir);
}

function loadAllSnapshots(
  rootDir: string,
  env: NodeJS.ProcessEnv = process.env,
): ClientSessionSnapshot[] {
  const snapshots: ClientSessionSnapshot[] = [];
  for (const filePath of listSessionFiles(rootDir, env)) {
    try {
      snapshots.push(loadSnapshotFile(filePath, rootDir));
    } catch {

    }
  }
  return snapshots.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

function writeSnapshot(
  snapshot: ClientSessionSnapshot,
  env: NodeJS.ProcessEnv = process.env,
): void {
  const dir = getSessionProjectDir(snapshot.rootDir, env);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const filePath = getSessionPath(snapshot.rootDir, snapshot.id, env);
  const tempPath = `${filePath}.${process.pid}.tmp`;
  writeFileSync(tempPath, `${JSON.stringify(snapshot, null, 2)}\n`, {
    encoding: 'utf8',
    mode: 0o600,
  });
  renameSync(tempPath, filePath);
}

function assertSessionNameAvailable(
  rootDir: string,
  name: string | null,
  sessionId: string,
  env: NodeJS.ProcessEnv = process.env,
): void {
  if (!name) return;
  const duplicate = loadAllSnapshots(rootDir, env).find(
    (snapshot) => snapshot.name === name && snapshot.id !== sessionId,
  );
  if (duplicate) {
    throw new Error(
      `Session name "${name}" is already used by ${duplicate.id}. Use --session "${name}" to resume it or choose a different name.`,
    );
  }
}






function listAllSessionIds(env: NodeJS.ProcessEnv = process.env): Set<string> {
  const ids = new Set<string>();
  const projectsDir = path.join(getSessionBaseDir(env), 'sessions', 'projects');
  if (!existsSync(projectsDir)) return ids;
  try {
    for (const project of readdirSync(projectsDir)) {
      const dir = path.join(projectsDir, project);
      try {
        for (const file of readdirSync(dir)) {
          if (file.endsWith('.json')) ids.add(path.basename(file, '.json'));
        }
      } catch {


      }
    }
  } catch {
    return ids;
  }
  return ids;
}

export function pruneSavedSessions(
  rootDir: string,
  env: NodeJS.ProcessEnv = process.env,
): void {
  const snapshots =
    listSessionFiles(rootDir, env).length > MAX_RECENT_SESSIONS ? loadAllSnapshots(rootDir, env) : [];
  const keep = new Set(snapshots.slice(0, MAX_RECENT_SESSIONS).map((snapshot) => snapshot.id));
  for (const snapshot of snapshots.slice(MAX_RECENT_SESSIONS)) {
    if (!keep.has(snapshot.id)) {
      rmSync(getSessionPath(rootDir, snapshot.id, env), { force: true });



      pruneSessionImages(snapshot.id, env);
    }
  }





  sweepOrphanSessionImages({
    activeSessionIds: listAllSessionIds(env),
    env,
  });
  sweepGeneratedImages({ env });
}



export function readGitBranch(rootDir: string): string | null {
  if (!gitAvailable()) return null;
  try {
    const result = spawnSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
      cwd: rootDir,
      encoding: 'utf8',
      timeout: 1500,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    const branch = result.status === 0 ? String(result.stdout ?? '').trim() : '';
    return branch && branch !== 'HEAD' ? branch : null;
  } catch {
    return null;
  }
}

export function snapshotFromSession(session: SessionState): ClientSessionSnapshot {
  const now = new Date().toISOString();
  const createdAt = normalizeIsoDate(session.sessionCreatedAt ?? now);
  session.sessionCreatedAt = createdAt;
  session.sessionUpdatedAt = now;
  return {
    version: SESSION_STORE_VERSION,
    id: session.sessionId,
    name: normalizeSessionName(session.sessionName ?? null),
    rootDir: path.resolve(session.rootDir),
    projectKey: getSessionProjectKey(session.rootDir),
    createdAt,
    updatedAt: now,
    modelId: session.modelId,
    branch: readGitBranch(session.rootDir),
    lastPromptAt: session.sessionLastPromptAt ?? null,
    history: cloneJson(session.history),
    clientState: {
      editCounter: session.clientState.editCounter,
      editJournal: normalizeAssistantEditJournal(session.clientState.editJournal),
      stickyFilePaths: Array.from(session.clientState.stickyFilePaths),
      safety: cloneSessionSafetyState(
        session.clientState.safety ?? createSessionSafetyState(),
      ),
    },
    serverState: sanitizeOpaqueState(session.serverState),
  };
}

export function saveSessionState(
  session: SessionState,
  env: NodeJS.ProcessEnv = process.env,
): ClientSessionSnapshot {
  const snapshot = snapshotFromSession(session);
  assertSessionNameAvailable(snapshot.rootDir, snapshot.name, snapshot.id, env);
  writeSnapshot(snapshot, env);
  pruneSavedSessions(snapshot.rootDir, env);
  return snapshot;
}

export function applySessionSnapshot(
  session: SessionState,
  snapshot: ClientSessionSnapshot,
  options: {
    modelOverride?: number | null;
    preserveAgentMode?: boolean;
  } = {},
): void {
  const currentAgentMode = session.agentMode;



  const previousSessionId = session.sessionId;
  session.sessionId = snapshot.id;
  session.sessionName = snapshot.name;
  session.sessionCreatedAt = snapshot.createdAt;
  session.sessionUpdatedAt = snapshot.updatedAt;
  session.sessionLastPromptAt =
    snapshot.lastPromptAt ?? session.sessionLastPromptAt ?? null;
  session.modelId = Number(options.modelOverride ?? snapshot.modelId);
  session.history = cloneJson(snapshot.history);
  session.serverState = sanitizeOpaqueState(snapshot.serverState);
  session.agentMode = options.preserveAgentMode ? currentAgentMode : 'default';
  session.autoYes = session.agentMode === 'auto-accept';
  if (previousSessionId !== session.sessionId) {
    session.grants = createSessionGrants();
  }
  session.turnState = {
    id: null,
    historyStartIndex: session.history.length,
    retrievedFilePaths: [],
    injectedContext: '',
    userInput: '',
  };
  session.clientState = {
    stickyFilePaths: new Set(snapshot.clientState.stickyFilePaths),
    editJournal: normalizeAssistantEditJournal(snapshot.clientState.editJournal),
    editCounter: Math.max(0, snapshot.clientState.editCounter ?? 0),
    safety: mergeLocalSessionSafetyState(
      session.clientState.safety,
      snapshot.clientState.safety,
    ),
  };
}





export function sessionHasUserMessage(session: SessionState): boolean {
  return session.history.some((entry) => Boolean(userPromptText(entry)));
}

function extractMarkedSection(text: string, marker: string): string {
  const index = text.indexOf(marker);
  if (index === -1) return '';
  const after = text.slice(index + marker.length).trimStart();
  const end = after.indexOf('\n\n');
  return (end === -1 ? after : after.slice(0, end)).trim();
}








export function userPromptText(entry: ChatMessage | undefined): string {
  if (!entry || entry.role !== 'user' || entry.kind !== 'turnStart') return '';
  const text = (entry.parts ?? [])
    .map((part: any) => (typeof part?.text === 'string' ? part.text : ''))
    .filter(Boolean)
    .join('\n')
    .trim();
  if (!text) return '';
  const request =
    extractMarkedSection(text, 'Current user request:') ||
    extractMarkedSection(text, 'User request:');
  const message =
    extractMarkedSection(text, 'Current user message:') ||
    extractMarkedSection(text, 'User message:');
  return (request || message || text).trim();
}





function extractFirstUserPrompt(history: ChatMessage[]): string {
  for (const entry of history) {
    const text = userPromptText(entry);
    if (text) return singleLinePreview(text, 120);
  }
  return '';
}

function metadataFromSnapshot(snapshot: ClientSessionSnapshot): SessionMetadata {
  return {
    id: snapshot.id,
    name: snapshot.name,
    rootDir: snapshot.rootDir,
    createdAt: snapshot.createdAt,
    updatedAt: snapshot.updatedAt,
    modelId: snapshot.modelId,
    messageCount: snapshot.history.length,


    lastUserMessage: extractFirstUserPrompt(snapshot.history),
    summaryPreview: '',
    branch: snapshot.branch ?? null,
    lastPromptAt: snapshot.lastPromptAt ?? null,
  };
}

export function listSessionMetadata(
  rootDir: string,
  env: NodeJS.ProcessEnv = process.env,
): SessionMetadata[] {
  return loadAllSnapshots(rootDir, env).map(metadataFromSnapshot);
}

export function loadSessionSnapshot(
  rootDir: string,
  identifier: string,
  env: NodeJS.ProcessEnv = process.env,
): ClientSessionSnapshot | null {
  const target = String(identifier ?? '').trim();
  if (!target) return null;
  try {
    const snapshot = loadSnapshotFile(getSessionPath(rootDir, target, env), rootDir);
    if (snapshot.id === target) return snapshot;
  } catch {
  }
  const snapshots = loadAllSnapshots(rootDir, env);
  return (
    snapshots.find((snapshot) => snapshot.id === target) ??
    snapshots.find((snapshot) => snapshot.name === target) ??
    null
  );
}

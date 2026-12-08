import { chat, models } from './api/index.js';
import type { CliAuthConfig } from './api/auth.js';
import { formatTurnRecoveryStatus } from './api/turn-recovery.js';
import { killBackgroundJob, listBackgroundJobs } from './background-jobs.js';
import type { ReasoningEffort } from './reasoning-effort.js';
import { withTuiMode } from './runtime-mode.js';
import { createSession, disposeSession } from './session.js';
import { runWithSession } from './session-context.js';
import { stripControlCharacters } from './ui/tui/text.js';

export async function runOneShot({
  config,
  rootDir,
  input,
  autoYes,
  model,
  effort,
  signal,
  onStatus,
}: {
  config: CliAuthConfig;
  rootDir: string;
  input: string;
  autoYes: boolean;
  model: string | null;
  effort: ReasoningEffort | null;
  signal: AbortSignal;
  onStatus: (message: string) => void;
}): Promise<string> {
  const serverModels = await models.fetchServerModels({ config, signal });
  const modelId = model
    ? models.resolveRunModel(model, serverModels)
    : models.selectServerModel({
        cached: models.selectCacheForServer(models.readCachedServerModels(), config.serverUrl),
        serverModels,
      });
  const unsupportedInteraction = new AbortController();
  const turnSignal = AbortSignal.any([signal, unsupportedInteraction.signal]);
  const requireInteractive = (message: string): never => {
    const error = new Error(message);
    unsupportedInteraction.abort(error);
    throw error;
  };
  const report = (message: string) => {
    const text = stripControlCharacters(message).trim();
    if (text) onStatus(text);
  };
  const session = createSession({
    rootDir,
    modelId,
    autoYes,
    onStatus: report,
    onContextLog: report,
    requestPermission: async ({ alwaysAsk }) => requireInteractive(
      alwaysAsk
        ? 'This action requires approval in an interactive session.'
        : 'This action requires approval. Use --yes to approve actions in a trusted one-shot request.',
    ),
    requestUserInput: async () => requireInteractive(
      'The request needs an answer from you. Run it in an interactive session.',
    ),
  });
  session.onProgressUpdate = report;
  session.onRecovery = (status) => report(formatTurnRecoveryStatus(status));

  return runWithSession(session.sessionId, () => withTuiMode(async () => {
    try {
      const result = await chat.sendServerUserMessage({
        config,
        session,
        input,
        signal: turnSignal,
        reasoningEffort: effort ?? undefined,
        supportsJobFollowUp: false,
        persistFailedSession: false,
      });
      turnSignal.throwIfAborted();
      if (result.waitingForApproval) throw new Error('The request still needs approval.');
      if (result.waitingForJobs?.length) {
        throw new Error('The request ended while waiting for background work.');
      }
      if (result.toolBudgetReached) throw new Error('The request reached its tool limit before completing.');
      if (typeof result.text !== 'string' || !result.text.trim()) {
        throw new Error('The request completed without a final answer.');
      }
      return result.text;
    } catch (error) {
      turnSignal.throwIfAborted();
      throw error;
    } finally {
      const runningJobs = listBackgroundJobs().filter((job) => job.status === 'running');
      if (runningJobs.length) {
        report(`Stopping background jobs as the one-shot run exits: ${runningJobs.map((job) => job.id).join(', ')}.`);
        await Promise.all(runningJobs.map((job) => killBackgroundJob(job.id)));
      }
      await disposeSession(session);
    }
  }));
}

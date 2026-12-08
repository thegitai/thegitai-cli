import { AsyncLocalStorage } from 'node:async_hooks';
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { storeSessionImageBytes } from '../core/session-image-store.js';
import { denialNote, userSaid, type ComputerDesktop } from '../permissions.js';
import { scopedSessionId } from '../session-context.js';
import type { ToolContext, ToolResponse } from './types.js';

export const COMPUTER_OPERATIONS = [
  'list_apps',
  'open_app',
  'get_app_state',
  'click',
  'perform_secondary_action',
  'set_value',
  'type_text',
  'press_key',
  'scroll',
  'drag',
  'zoom',
  'hover',
  'move_window',
] as const;

const CALL_TIMEOUT_MS = 90_000;
const TYPE_MS_PER_CHARACTER = 20;
const SCREEN_CHECK_MS = 3_000;
const PAUSE_LIMIT_MS = 25 * 60_000;
const WAIT_SECONDS = 20;

type Pending = { resolve: (value: any) => void; timer: NodeJS.Timeout };

let helper: {
  proc: ChildProcess;
  pending: Map<number, Pending>;
  nextId: number;
  inUse: boolean;
  path: string;
  env: NodeJS.ProcessEnv;
} | null = null;

const currentTurn = new AsyncLocalStorage<symbol>();
const computerUsers = new Set<symbol>();

function defaultHelperPath(env: NodeJS.ProcessEnv): string | null {
  if (process.platform === 'win32') {
    const local = env.LOCALAPPDATA?.trim();
    return local ? path.win32.join(local, 'thegitai', 'computer', 'helper.exe') : null;
  }
  const home = env.HOME?.trim();
  const dataHome = env.XDG_DATA_HOME?.trim() || (home ? path.join(home, '.local', 'share') : '');
  return dataHome ? path.join(dataHome, 'thegitai', 'computer', 'helper') : null;
}

export function computerHelperPath(env: NodeJS.ProcessEnv = process.env): string | null {
  const candidate = String(env.THEGITAI_COMPUTER_HELPER ?? '').trim() || defaultHelperPath(env);
  if (!candidate) return null;
  try {
    fs.accessSync(candidate, fs.constants.X_OK);
    return candidate;
  } catch {
    return null;
  }
}

function startHelper(helperPath: string, env: NodeJS.ProcessEnv) {


  const proc = spawn(helperPath, [], { stdio: ['pipe', 'pipe', 'ignore'], env });
  const state = { proc, pending: new Map<number, Pending>(), nextId: 1, inUse: false, path: helperPath, env };
  readline.createInterface({ input: proc.stdout! }).on('line', (line) => {
    let message: any;
    try {
      message = JSON.parse(line);
    } catch {
      return;
    }
    const waiting = state.pending.get(Number(message?.id));
    if (!waiting) return;
    state.pending.delete(Number(message.id));
    clearTimeout(waiting.timer);
    waiting.resolve(message);
  });
  const fail = (reason: string) => {
    for (const [id, waiting] of state.pending) {
      clearTimeout(waiting.timer);
      waiting.resolve({ id, ok: false, error: reason });
    }
    state.pending.clear();
    if (helper === state) helper = null;
  };
  proc.on('exit', (code) => fail(`The desktop helper stopped (exit ${code}).`));
  proc.on('error', (error) => fail(`The desktop helper could not start: ${error.message}`));
  return state;
}

function send(
  helperPath: string,
  env: NodeJS.ProcessEnv,
  request: Record<string, unknown>,
  signal?: AbortSignal,
  probe?: { timeoutMs: number },
): Promise<any> {
  if (!helper) helper = startHelper(helperPath, env);
  const state = helper;
  if (request.op !== 'end' && !probe) state.inUse = true;
  const id = state.nextId++;
  const owner = currentTurn.getStore();
  const stop = (): boolean => {
    if (!state.pending.has(id) || helper !== state) return false;
    if ([...computerUsers].some((user) => user !== owner)) return false;
    state.inUse = false;
    state.proc.stdin!.write(`${JSON.stringify({ op: 'end', id: state.nextId++ })}\n`);
    return true;
  };
  const timeoutMs = probe?.timeoutMs ?? CALL_TIMEOUT_MS +
    (request.op === 'type_text' ? String(request.text ?? '').length * TYPE_MS_PER_CHARACTER : 0);
  return new Promise<any>((resolve) => {
    const timer = setTimeout(() => {
      const stopped = probe ? false : stop();
      state.pending.delete(id);
      const seconds = Math.round(timeoutMs / 1000);
      resolve({
        id,
        ok: false,
        error: `The desktop helper did not answer within ${seconds}s${stopped ? ', so the action was stopped' : ''}.`,
      });
    }, timeoutMs);
    state.pending.set(id, { resolve, timer });
    state.proc.stdin!.write(`${JSON.stringify({ ...request, id })}\n`);
    signal?.addEventListener('abort', stop, { once: true });
  }).finally(() => signal?.removeEventListener('abort', stop));
}

const taskChoices = new Map<string, ComputerDesktop | 'denied'>();
const pendingChoices = new Map<string, Promise<ComputerDesktop | null>>();
const deniedNotes = new Map<string, string>();

function conversation(): string {
  return scopedSessionId() ?? '';
}

function promptBody(screenNeedsLogin: boolean): string {
  if (process.platform === 'win32') {
    return "It works on your screen: it moves your pointer and types until it's done. Press Esc anytime to take over.";
  }
  const background = process.platform === 'darwin'
    ? 'In the background, it works on a virtual display in your login session. Adding the display can briefly move your pointer before restoring it. Targeted input is experimental: some apps can take focus or ignore gestures. Hover requires control on your screen. You can move the same running window to your desktop afterward. '
    : 'In the background, it works on a screen of its own with its own mouse and keyboard, so you keep yours. ';
  if (screenNeedsLogin) {
    return background +
      'You can watch it in a small window.\n' +
      'To let it work on your screen, log out and back in once, then ask again.';
  }
  return background +
  'You can watch it in a small window.\n' +
  "On your screen, it moves your pointer and types until it's done. Press Esc anytime to take over.";
}

async function screenNeedsLogin(helperPath: string, env: NodeJS.ProcessEnv, signal?: AbortSignal): Promise<boolean> {
  if (process.platform !== 'linux') return false;
  const reply = await send(helperPath, env, { op: 'screen_ready' }, signal, { timeoutMs: SCREEN_CHECK_MS });
  return reply?.ok === true && reply.text === 'log_in';
}

async function askForDesktop(
  context: ToolContext,
  key: string,
  helperPath: string,
  env: NodeJS.ProcessEnv,
): Promise<ComputerDesktop | null> {
  if (!context.requestPermission) return null;
  const needsLogin = await screenNeedsLogin(helperPath, env, context.signal);
  context.signal?.throwIfAborted();
  const decision = await context.requestPermission({
    bucket: 'computer',
    alwaysAsk: true,
    title: 'TheGitAI wants to use apps on this computer',
    body: promptBody(needsLogin),
    options: process.platform === 'win32'
      ? [
          { label: 'Allow on my screen', decision: { kind: 'computer', desktop: 'screen', session: false } },
          { label: 'Allow on my screen for this session', decision: { kind: 'computer', desktop: 'screen', session: true } },
          { label: 'Deny', decision: { kind: 'deny' } },
        ]
      : [
          { label: 'Allow in the background', decision: { kind: 'computer', desktop: 'background', session: false } },
          { label: 'Allow on my screen', decision: { kind: 'computer', desktop: 'screen', session: false } },
          {
            label: 'Allow in the background for this session',
            decision: { kind: 'computer', desktop: 'background', session: true },
          },
          { label: 'Allow on my screen for this session', decision: { kind: 'computer', desktop: 'screen', session: true } },
          { label: 'Deny', decision: { kind: 'deny' } },
        ],
  });
  if (decision.kind !== 'computer') {
    taskChoices.set(key, 'denied');
    deniedNotes.set(key, denialNote(decision));
    return null;
  }
  if (decision.session && context.grants) context.grants.computer = decision.desktop;
  taskChoices.set(key, decision.desktop);
  return decision.desktop;
}

function chooseDesktop(
  context: ToolContext,
  helperPath: string,
  env: NodeJS.ProcessEnv,
): Promise<ComputerDesktop | null> {
  const remembered = context.grants?.computer;
  if (remembered) return Promise.resolve(remembered);
  const key = conversation();
  const choice = taskChoices.get(key);
  if (choice === 'denied') return Promise.resolve(null);
  if (choice) return Promise.resolve(choice);
  let pending = pendingChoices.get(key);
  if (!pending) {
    pending = askForDesktop(context, key, helperPath, env).finally(() => pendingChoices.delete(key));
    pendingChoices.set(key, pending);
  }
  return pending;
}

function askAgain(context: ToolContext): void {
  if (!context.requestPermission) return;
  if (context.grants) delete context.grants.computer;
  const key = conversation();
  if (taskChoices.get(key) !== 'denied') taskChoices.delete(key);
}

function permissionLine(context: ToolContext, desktop: ComputerDesktop): string {
  const where = desktop === 'background' ? "TheGitAI's background screen" : "the user's own screen";
  const span = context.grants?.computer === desktop ? 'for this session' : 'for this request';
  return `Permission: ${where}, ${span}.`;
}

function stoppedNote(desktop: ComputerDesktop): string {
  const how = desktop === 'background' ? " with Stop in the window showing TheGitAI's screen" : '';
  return `The user took back control${how}. That is their choice, not an error: do not use the computer tools again for this request, and tell them what you had done.`;
}

const CLOSED_NOTE =
  "The user closed the window showing TheGitAI's screen, which closes that screen and the apps on it. " +
  'That is their choice, not an error: do not use the computer tools again for this request, and tell them what you had done.';

const RESUMED_NOTE =
  "The user paused you on TheGitAI's screen to use it themselves, then pressed Resume. That is their choice, not an error. " +
  'This action was stopped and may have done only part of its work. Look at the app again before you continue, ' +
  'do not repeat what already took effect, and expect changes they made while you waited.';

const STILL_PAUSED_NOTE =
  "The user paused you on TheGitAI's screen and has not pressed Resume yet. That is their choice, not an error. " +
  'Do not use the computer tools again for now: tell them what is left, and that they can ask you in the chat to continue when they are ready.';

async function waitForResume(
  context: ToolContext,
  helperPath: string,
  env: NodeJS.ProcessEnv,
  desktop: ComputerDesktop,
): Promise<'resumed' | 'stopped' | 'closed' | 'paused'> {
  context.onStatus("Paused on TheGitAI's screen. Waiting for Resume.");
  const started = Date.now();
  while (Date.now() - started < PAUSE_LIMIT_MS) {
    context.signal?.throwIfAborted();
    const reply = await send(helperPath, env, { op: 'wait', desktop, seconds: WAIT_SECONDS }, context.signal);
    context.signal?.throwIfAborted();
    if (!reply?.ok) return 'paused';
    if (reply.text === 'resumed' || reply.text === 'stopped' || reply.text === 'closed') return reply.text;
  }
  return 'paused';
}

export async function withComputerTurn<T>(run: () => Promise<T>): Promise<T> {
  const token = Symbol();
  const key = conversation();
  try {
    return await currentTurn.run(token, run);
  } finally {
    computerUsers.delete(token);
    taskChoices.delete(key);
    deniedNotes.delete(key);
    if (computerUsers.size === 0) await releaseComputerAfterTurn();
  }
}

async function releaseComputerAfterTurn(): Promise<void> {
  if (!helper?.inUse) return;
  helper.inUse = false;
  await send(helper.path, helper.env, { op: 'end' });
}

export function disconnectComputerHelper(): void {
  const state = helper;
  helper = null;
  if (!state) return;
  for (const [id, waiting] of state.pending) {
    clearTimeout(waiting.timer);
    waiting.resolve({ id, ok: false, error: 'The CLI session closed.' });
  }
  state.pending.clear();
  state.proc.stdin?.end();
}

export function computerTool(operation: (typeof COMPUTER_OPERATIONS)[number]) {
  return async (context: ToolContext, args: Record<string, unknown>): Promise<ToolResponse> => {
    const env = context.env ?? process.env;
    const helperPath = computerHelperPath(env);
    if (!helperPath) {
      return {
        ok: false,
        error: 'Desktop control is not set up on this machine.',
        failureCategory: 'policy_blocked',
      };
    }
    if (operation === 'list_apps' && args.ask_again === true) askAgain(context);
    const request = { ...args };
    delete request.ask_again;
    const desktop = await chooseDesktop(context, helperPath, env);
    context.signal?.throwIfAborted();
    if (!desktop) {
      return {
        ok: false,
        error: context.requestPermission
          ? `The user did not allow TheGitAI to use apps on this computer for this request. Do not use the computer tools again for it; do it another way or tell the user.${userSaid(deniedNotes.get(conversation()) ?? '')}`
          : 'Using apps on this computer needs the user to allow it, and they cannot be asked here.',
        failureCategory: 'user_declined',
      };
    }
    const title = String(args.title ?? '').trim();
    context.onStatus(title || operation.replace(/_/g, ' '));
    const turn = currentTurn.getStore();
    if (turn) computerUsers.add(turn);
    const reply = await send(helperPath, env, { ...request, op: operation, desktop }, context.signal);
    if (reply?.paused) {
      const outcome = await waitForResume(context, helperPath, env, desktop);
      return {
        ok: false,
        error: outcome === 'resumed' ? RESUMED_NOTE
          : outcome === 'stopped' ? stoppedNote(desktop)
          : outcome === 'closed' ? CLOSED_NOTE
          : STILL_PAUSED_NOTE,
        failureCategory: 'user_declined',
        userControl: outcome,
        desktop,
      };
    }
    if (reply?.skipped) {
      return { ok: false, skipped: true, error: String(reply.error ?? ''), failureCategory: 'command_failed', desktop };
    }
    if (reply?.cancelled && !String(reply.error ?? '').startsWith('Only the user can fix this')) {
      return {
        ok: false,
        error: reply.closed ? CLOSED_NOTE : stoppedNote(desktop),
        failureCategory: 'user_declined',
        userControl: reply.closed ? 'closed' : 'stopped',
        desktop,
      };
    }
    if (!reply?.ok) {
      return {
        ok: false,
        error: `${String(reply?.error ?? 'The desktop helper failed.')}\n${permissionLine(context, desktop)}`,
        failureCategory: 'command_failed',
        desktop,
      };
    }
    const { png, width, height, text } = reply;
    const result: ToolResponse = { ok: true, state: `${String(text ?? '')}\n${permissionLine(context, desktop)}`, desktop };
    if (typeof png === 'string') {
      result.screenshot = { width, height };
      result.imageBytes = { base64Data: png, mimeType: 'image/png' };
      if (context.sessionId) {
        try {
          const stored = storeSessionImageBytes({
            sessionId: context.sessionId,
            base64Data: png,
            mimeType: 'image/png',
            env: context.env,
          });
          result.imageBytes.cachePath = stored.cachePath;
          result.imageBytes.index = stored.index;
        } catch {}
      }
    }
    return result;
  };
}

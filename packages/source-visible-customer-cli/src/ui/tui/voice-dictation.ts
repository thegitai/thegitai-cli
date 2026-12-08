import { existsSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { matchesShortcut, shortcutLabel, type ShortcutOverrides } from '../../keyboard-shortcuts.js';
import type { VoiceMode } from '../../preferences.js';
import type { TuiKeyEvent } from './types.js';

export interface VoiceActivity {
  phase: 'warmup' | 'starting' | 'recording' | 'transcribing';
  mode: VoiceMode;
  startedAt: number | null;
  levels: number[];
  interim: string;
  tick: number;
}

export interface VoiceShellState {
  input: string;
  cursor: number;
  busy: boolean;
  shortcuts: ShortcutOverrides;
  voiceEnabled: boolean;
  voiceMode: VoiceMode;
  voice: VoiceActivity | null;
}

export type VoiceTuiEvent =
  | { kind: 'voiceStarted'; recorder: string; path?: string }
  | { kind: 'voiceLevel'; level: number; audio?: string; path?: string }
  | { kind: 'voiceDone'; path: string; seconds: number }
  | { kind: 'voiceError'; code: string; detail: string; path?: string }
  | { kind: 'voiceProbe'; ok: boolean; code: string; detail: string };

export interface VoiceProbeResult {
  ok: boolean;
  code: string;
  detail: string;
}

export interface VoiceDictationDeps<S extends VoiceShellState> {
  getState(): S;
  update(change: (state: S) => S): void;
  canDictate(state: S): boolean;
  start(path: string, maxSeconds: number): void;
  stop(): void;
  cancel(): void;
  probe(): void;
  scratchDir(): string;
  transcribe(audio: Uint8Array, signal: AbortSignal): Promise<string>;
  openStream?(onText: (text: string) => void): { send(chunk: Uint8Array): void; close(): void } | null;
  report(message: string): void;
  notice(message: string): void;
  status(message: string): void;
  now?: () => number;
}

export const VOICE_MAX_SECONDS = 120;
const REPEAT_GAP_MS = 150;
const RUN_RESET_MS = 1000;
const FIRST_RELEASE_MS = 750;
const MIN_RELEASE_MS = 260;
const TAP_DEBOUNCE_MS = 180;
const MIN_SECONDS = 0.4;
const SPEECH_LEVEL = 12;
const LOUD_LEVEL = 30;
const SILENCE_STOP_MS = 15_000;
const LEVEL_HISTORY = 8;
const PROBE_TIMEOUT_MS = 5000;
const UNHEARD_BEFORE_HINT = 3;

export function voiceKeyLabel(shortcuts: ShortcutOverrides = {}): string {
  return shortcutLabel('pushToTalk', shortcuts);
}

export function voiceHint(state: Pick<VoiceShellState, 'shortcuts' | 'voiceMode'>): string {
  return `${state.voiceMode === 'tap' ? 'tap' : 'hold'} ${voiceKeyLabel(state.shortcuts).toLowerCase()} to speak`;
}

function isPlainSpace(key: TuiKeyEvent): boolean {
  return key.input === ' ' && !key.ctrl && !key.meta;
}

function isCancelKey(key: TuiKeyEvent): boolean {
  return key.escape || (key.ctrl && !key.meta && key.input.toLowerCase() === 'c');
}

export function joinDictatedText(input: string, cursor: number, text: string): { input: string; cursor: number } {
  const clean = text.trim();
  if (!clean) return { input, cursor };
  const before = input.slice(0, cursor);
  const after = input.slice(cursor);
  const lead = before && !/\s$/.test(before) ? ' ' : '';
  const trail = after && !/^\s/.test(after) ? ' ' : '';
  const inserted = `${lead}${clean}${trail}`;
  return { input: `${before}${inserted}${after}`, cursor: before.length + lead.length + clean.length };
}

export function createVoiceDictation<S extends VoiceShellState>(deps: VoiceDictationDeps<S>) {
  const now = deps.now ?? (() => Date.now());
  let run: { times: number[]; input: string; cursor: number } | null = null;
  let lastPush = 0;
  let pushes = 0;
  let releaseAfter = FIRST_RELEASE_MS;
  let started = false;
  let stopRequested = false;
  let maxLevel = 0;
  let lastLoud = 0;
  let file: string | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let upload: AbortController | null = null;
  let probeWaiter: ((result: VoiceProbeResult) => void) | null = null;
  let stream: { send(chunk: Uint8Array): void; close(): void } | null = null;
  let spinner: ReturnType<typeof setInterval> | null = null;
  let warmupTimer: ReturnType<typeof setTimeout> | null = null;
  let unheard = 0;

  const heardNothing = () => {
    unheard += 1;
    if (unheard < UNHEARD_BEFORE_HINT) return;
    unheard = 0;
    deps.notice(`Nothing was heard in the last ${UNHEARD_BEFORE_HINT} recordings. ${voiceErrorMessage('silent')}`);
  };

  const activityOf = (phase: VoiceActivity['phase'], mode: VoiceMode, startedAt: number | null = null): VoiceActivity => ({
    phase,
    mode,
    startedAt,
    levels: [],
    interim: '',
    tick: 0,
  });

  const setActivity = (activity: VoiceActivity | null) =>
    deps.update((state) => ({ ...state, voice: activity }));

  const patchActivity = (patch: Partial<VoiceActivity>) =>
    deps.update((state) => (state.voice ? { ...state, voice: { ...state.voice, ...patch } } : state));

  const closeStream = () => {
    stream?.close();
    stream = null;
  };

  const removeFile = () => {
    if (file) rmSync(file, { force: true });
    file = null;
  };

  const clearTimer = () => {
    if (timer) clearInterval(timer);
    timer = null;
  };

  const endWarmup = () => {
    if (warmupTimer) clearTimeout(warmupTimer);
    warmupTimer = null;
    if (deps.getState().voice?.phase === 'warmup') setActivity(null);
  };

  const reset = () => {
    clearTimer();
    closeStream();
    if (spinner) clearInterval(spinner);
    spinner = null;
    removeFile();
    run = null;
    started = false;
    stopRequested = false;
    setActivity(null);
  };

  const pushKey = (key: TuiKeyEvent, shortcuts: ShortcutOverrides) =>
    matchesShortcut('pushToTalk', key, shortcuts);

  const begin = (mode: VoiceMode) => {
    const at = now();
    file = path.join(deps.scratchDir(), `voice-${randomUUID()}.wav`);
    started = false;
    stopRequested = false;
    maxLevel = 0;
    lastLoud = at;
    lastPush = at;
    pushes = 0;
    if (warmupTimer) clearTimeout(warmupTimer);
    warmupTimer = null;
    setActivity(activityOf('starting', mode));
    closeStream();
    stream = deps.openStream?.((text) => {
      const phase = deps.getState().voice?.phase;
      if (phase === 'starting' || phase === 'recording' || phase === 'transcribing') patchActivity({ interim: text });
    }) ?? null;
    deps.start(file, VOICE_MAX_SECONDS);
    clearTimer();
    timer = setInterval(tick, 50);
  };

  const finish = () => {
    if (stopRequested) return;
    stopRequested = true;
    clearTimer();
    if (!started) {
      deps.cancel();
      reset();
      return;
    }
    closeStream();
    deps.stop();
  };

  const tick = () => {
    const state = deps.getState();
    const activity = state.voice;
    if (!activity || activity.phase === 'transcribing') return;
    if (!deps.canDictate(state)) {
      finish();
      return;
    }
    const at = now();
    if (activity.mode === 'hold' && at - lastPush > releaseAfter) {
      finish();
      return;
    }
    if (activity.mode === 'tap' && started && at - lastLoud > SILENCE_STOP_MS) {
      deps.status('Stopped after 15 seconds of silence');
      finish();
    }
  };

  const cancel = () => {
    const activity = deps.getState().voice;
    if (!activity) return;
    upload?.abort();
    upload = null;
    if (activity.phase !== 'transcribing') deps.cancel();
    reset();
  };

  const handleKey = (key: TuiKeyEvent): boolean => {
    const state = deps.getState();
    const activity = state.voice;
    const at = now();

    if (activity && activity.phase !== 'warmup') {
      if (!deps.canDictate(state)) {
        if (activity.phase !== 'transcribing') finish();
        if (activity.mode !== 'hold' || !pushKey(key, state.shortcuts)) return false;
        const held = at - lastPush < releaseAfter;
        if (held) lastPush = at;
        return held;
      }
      if (isCancelKey(key)) {
        cancel();
        return true;
      }
      if (key.returnKey) {
        if (activity.phase !== 'transcribing') finish();
        return true;
      }
      if (!pushKey(key, state.shortcuts)) return false;
      if (activity.phase === 'transcribing') return true;
      if (activity.mode === 'hold') {
        const gap = at - lastPush;
        lastPush = at;
        pushes += 1;
        if (pushes > 1 || gap < REPEAT_GAP_MS) {
          releaseAfter = Math.min(FIRST_RELEASE_MS, Math.max(MIN_RELEASE_MS, gap * 3));
        }
        return true;
      }
      const gap = at - lastPush;
      lastPush = at;
      if (gap > TAP_DEBOUNCE_MS) finish();
      return true;
    }

    if (!state.voiceEnabled || !pushKey(key, state.shortcuts) || !deps.canDictate(state)) {
      endWarmup();
      run = null;
      return false;
    }

    const space = isPlainSpace(key);
    if (state.voiceMode === 'tap') {
      if (space && (state.input || state.cursor)) return false;
      begin('tap');
      return true;
    }
    if (!space) {
      releaseAfter = FIRST_RELEASE_MS;
      begin('hold');
      return true;
    }
    if (!run || at - run.times[run.times.length - 1]! > RUN_RESET_MS) {
      endWarmup();
      run = { times: [at], input: state.input, cursor: state.cursor };
      return false;
    }
    run.times.push(at);
    const gaps = run.times.slice(1).map((time, index) => time - run!.times[index]!);
    const fast = gaps.slice(-2).filter((gap) => gap < REPEAT_GAP_MS).length;
    if (fast < 2) {
      if (fast === 1) {
        setActivity(activityOf('warmup', 'hold'));
        if (warmupTimer) clearTimeout(warmupTimer);
        warmupTimer = setTimeout(endWarmup, REPEAT_GAP_MS * 2);
      } else endWarmup();
      return false;
    }
    const snapshot = run;
    run = null;
    releaseAfter = Math.max(MIN_RELEASE_MS, gaps[gaps.length - 1]! * 3);
    deps.update((current) => ({ ...current, input: snapshot.input, cursor: snapshot.cursor }));
    begin('hold');
    return true;
  };

  const transcribe = async (recording: string, seconds: number) => {
    if (seconds < MIN_SECONDS) {
      reset();
      return;
    }
    if (maxLevel < SPEECH_LEVEL) {
      reset();
      heardNothing();
      return;
    }
    patchActivity({ phase: 'transcribing', levels: [] });
    if (spinner) clearInterval(spinner);
    spinner = setInterval(() => patchActivity({ tick: (deps.getState().voice?.tick ?? 0) + 1 }), 120);
    const controller = new AbortController();
    upload = controller;
    try {
      const audio = readFileSync(recording);
      removeFile();
      const text = await deps.transcribe(audio, controller.signal);
      if (controller.signal.aborted) return;
      upload = null;
      reset();
      if (!text.trim()) {
        heardNothing();
        return;
      }
      unheard = 0;
      deps.update((state) => ({ ...state, ...joinDictatedText(state.input, state.cursor, text) }));
    } catch (error) {
      if (controller.signal.aborted) return;
      upload = null;
      reset();
      deps.report((error as Error).message || "Couldn't transcribe that, try again.");
    }
  };

  const handleEvent = (event: VoiceTuiEvent) => {
    if (event.kind === 'voiceProbe') {
      probeWaiter?.({ ok: event.ok, code: event.code, detail: event.detail });
      probeWaiter = null;
      return;
    }
    const activity = deps.getState().voice;
    if (event.kind !== 'voiceDone' && event.path !== undefined && event.path !== file) return;
    if (event.kind === 'voiceStarted') {
      if (!activity || activity.phase !== 'starting') return;
      started = true;
      lastLoud = now();
      patchActivity({ phase: 'recording', startedAt: now() });
      return;
    }
    if (event.kind === 'voiceLevel') {
      if (!activity || activity.phase !== 'recording') return;
      maxLevel = Math.max(maxLevel, event.level);
      if (event.level >= LOUD_LEVEL) lastLoud = now();
      if (event.audio && stream) stream.send(Buffer.from(event.audio, 'base64'));
      patchActivity({ levels: [...activity.levels, event.level].slice(-LEVEL_HISTORY) });
      return;
    }
    if (event.kind === 'voiceDone') {
      if (!activity || activity.phase === 'transcribing' || event.path !== file) {
        rmSync(event.path, { force: true });
        return;
      }
      clearTimer();
      closeStream();
      if (!stopRequested && activity.startedAt && now() - activity.startedAt >= VOICE_MAX_SECONDS * 1000 - 500) {
        deps.status('Stopped at the 2-minute limit');
      }
      void transcribe(event.path, event.seconds);
      return;
    }
    if (event.kind === 'voiceError') {
      if (!activity) return;
      const quiet = stopRequested && !started;
      reset();
      if (event.code === 'silent') heardNothing();
      else if (!quiet) deps.report(voiceErrorMessage(event.code, event.detail));
    }
  };

  const probe = (): Promise<VoiceProbeResult> =>
    new Promise((resolve) => {
      probeWaiter?.({ ok: false, code: 'failed', detail: '' });
      const timeout = setTimeout(() => {
        if (probeWaiter === done) probeWaiter = null;
        resolve({ ok: true, code: '', detail: '' });
      }, PROBE_TIMEOUT_MS);
      const done = (result: VoiceProbeResult) => {
        clearTimeout(timeout);
        resolve(result);
      };
      probeWaiter = done;
      deps.probe();
    });

  const dispose = () => {
    upload?.abort();
    upload = null;
    closeStream();
    if (spinner) clearInterval(spinner);
    if (warmupTimer) clearTimeout(warmupTimer);
    warmupTimer = null;
    if (deps.getState().voice && deps.getState().voice?.phase !== 'transcribing') deps.cancel();
    clearTimer();
    removeFile();
  };

  return { handleKey, handleEvent, cancel, probe, dispose };
}

export type VoiceDictation = ReturnType<typeof createVoiceDictation>;

function linuxInstallHint(): string {
  const has = (program: string) =>
    (process.env.PATH ?? '').split(':').some((entry) => entry && existsSync(path.join(entry, program)));
  if (has('apt')) return 'sudo apt install alsa-utils';
  if (has('dnf')) return 'sudo dnf install alsa-utils';
  if (has('pacman')) return 'sudo pacman -S alsa-utils';
  if (has('zypper')) return 'sudo zypper install alsa-utils';
  if (has('apk')) return 'sudo apk add alsa-utils';
  return 'install alsa-utils, pulseaudio-utils or pipewire';
}

export function voiceErrorMessage(code: string, detail = '', platform = process.platform): string {
  if (code === 'noRecorder') {
    return `Voice dictation needs an audio recorder (pw-record, parecord or arecord). Install one, then try again: ${linuxInstallHint()}`;
  }
  if (code === 'noMicrophone') return 'No microphone found. Connect one or check your sound input settings, then try again.';
  if (code === 'denied' || code === 'silent') {
    if (platform === 'darwin') {
      return code === 'denied'
        ? 'Microphone access is off for your terminal. Open System Settings > Privacy & Security > Microphone, allow your terminal app, then restart it.'
        : 'No sound from the microphone. If your terminal is not allowed yet, open System Settings > Privacy & Security > Microphone, allow it, then restart it.';
    }
    if (platform === 'win32') {
      return code === 'denied'
        ? 'Microphone access is blocked. Open Settings > Privacy & security > Microphone and turn on "Let desktop apps access your microphone".'
        : 'No sound from the microphone. Check Settings > System > Sound > Input, and that desktop apps may use the microphone.';
    }
    return code === 'denied'
      ? `Microphone access was denied${detail ? `: ${detail}` : '.'}`
      : 'No sound from the microphone. Check your input device and its level in your sound settings.';
  }
  return `Couldn't start recording${detail ? `: ${detail}` : '.'}`;
}

export function isRemoteSession(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.SSH_CONNECTION || env.SSH_CLIENT || env.SSH_TTY);
}

export const VOICE_GRADIENT = [51, 45, 39, 33, 69, 105, 141, 177].map((index) => `ansi256(${index})`);
const LEVEL_GLYPHS = '▁▂▃▄▅▆▇█';
const SPINNER = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏';

export function voiceClock(activity: VoiceActivity, at = Date.now()): string {
  const elapsed = Math.max(0, Math.floor((at - (activity.startedAt ?? at)) / 1000));
  return `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, '0')}`;
}

export function voiceLevelGlyph(level: number): string {
  return LEVEL_GLYPHS[Math.min(LEVEL_GLYPHS.length - 1, Math.max(0, Math.floor((level / 100) * LEVEL_GLYPHS.length)))]!;
}

export function voiceSpinner(tick: number): string {
  return SPINNER[tick % SPINNER.length]!;
}

export function voiceWave(levels: number[]): string[] {
  const recent = levels.slice(-LEVEL_HISTORY);
  return [...Array(Math.max(0, LEVEL_HISTORY - recent.length)).fill(0), ...recent].map(voiceLevelGlyph);
}

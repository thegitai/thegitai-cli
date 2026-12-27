import { shortcutLabel, type ShortcutOverrides } from '../../keyboard-shortcuts.js';
import type { AccountPlan } from '../../api/contracts.js';
import type { VoiceMode } from '../../preferences.js';
import {
  joinDictatedText,
  VOICE_GRADIENT,
  voiceClock,
  voiceHint,
  voiceLevelGlyph,
  voiceSpinner,
  voiceWave,
  type VoiceActivity,
} from './voice-dictation.js';
import { modelPickerWindow, modelPickerScrollLabel } from './model-picker-window.js';
import { fitModelLabel } from './model-label.js';
import { holidaySceneLines } from './holiday-scene.js';
import { projectModelEffort, type ProjectModelEfforts } from '../../project-model-preferences.js';
import { REASONING_EFFORTS, REASONING_EFFORT_LABELS, REASONING_EFFORT_DESCRIPTIONS, type ReasoningEffort } from '../../reasoning-effort.js';
import {
  agentModeColor,
  agentModeLabelTiers,
  agentModeShortLabel,
} from '../../agent-mode.js';
import { holidayLook, type HolidayLook } from '../../core/holiday.js';
import type { ServerModelInfo } from '../../api/models.js';
import type { SessionMetadata } from '../../session-store.js';
import { singleLinePreview, truncate } from '../../utils.js';
import {
  buildModelPickerOptions,
  formatClientTokenUsage,
  PAUSED_MODELS_NOTE,
  pausedModelCount,
} from '../repl.js';
import {
  getHiddenSlashCommandCount,
  getSlashCommandSuggestions,
  type SlashCommandOption,
} from '../slash-commands.js';
import {
  renderFormattedBodyLines,
  renderPreformattedBodyLines,
} from './markdown-render.js';
import {
  displayWidth,
  line,
  padToWidth,
  plainLine,
  sliceToWidth,
  span,
  wrapText,
} from './text.js';
import { isDarkTerminalBackground, mutedColor, mutedStyle } from './terminal-theme.js';
import {
  buildShortcutGroups,
  shortcutsPanelAvailable,
  type ShortcutGroup,
} from './shortcuts.js';
import type { TuiFrame, TuiLine, TuiSection, TuiSpan } from './types.js';
import {
  SKILLS_PICKER_ADD_HINT,
  SKILLS_PICKER_GROUP_TITLES,
  type SkillsPickerItem,
} from '../../skills-command.js';
import {
  buildUserInputOverlayLines,
  type UserInputPromptState,
  type UserInputViewport,
} from './user-input.js';
import {
  composerPromptLabel,
  frameContentWidth,
  splitComposerInput,
} from './composer-layout.js';

export interface DiffPreviewLine {
  content: string;
  kind: 'add' | 'context' | 'hunk' | 'remove';
  lineNumber: number | null;
}

export interface DiffPreviewModel {
  added: number;
  lines: DiffPreviewLine[];
  removed: number;
}

export type TranscriptKind =
  | 'assistant'
  | 'diff'
  | 'error'
  | 'system'
  | 'tool'
  | 'update'
  | 'user';

export interface TranscriptEntryDraft {
  body: string;
  diffPreview?: DiffPreviewModel;
  filePath?: string;
  kind: TranscriptKind;
  note?: string;
  preformatted?: boolean;
  steps?: string;
  commands?: Array<{ text: string; failed: boolean }>;
  moreCommands?: number;
  title: string;
  jobId?: string;
  todoList?: TodoDisplayItem[];
}

export interface TranscriptEntry extends TranscriptEntryDraft {
  id: number;
}

export type TodoDisplayStatus = 'pending' | 'in_progress' | 'completed';

export interface TodoDisplayItem {
  text: string;
  status: TodoDisplayStatus;
}

export interface BackgroundJobDisplay {
  id: string;
  command: string;
  status: 'running' | 'exited' | 'killed' | 'error';
  exitCode: number | null;
  startedAt: number;
  endedAt: number | null;
  firstOutputLine: string | null;
  tailLines: string[];
  detailLines?: string[];
}

export interface ShellState {

  recoveryStatus?: string;
  usageNotice?: TranscriptEntryDraft | null;
  plan?: AccountPlan;
  activeTurnInput: string;
  activeTurnInputPreformatted?: boolean;
  agentMode: import('../../agent-mode.js').AgentMode;
  approvalCursor: number;
  approvalNote?: string;
  approvalPrompt: {
    body: string;
    diffPreview?: DiffPreviewModel;
    filePath?: string;
    reason?: string;

    options?: { label: string; decision?: { kind: string } }[];
    title: string;
  } | null;

  approvalOpenedAt?: number | null;

  approvalScrollOffset: number;
  analyzingImages: number;
  generatingImage: boolean;
  autoYes: boolean;
  backgroundJobs: BackgroundJobDisplay[];
  busy: boolean;
  busyPausedAt: number | null;
  busySince: number | null;
  commandCursor: number;
  commandLog: string[];
  currentModelId: number;
  cursor: number;
  exitConfirmUntil: number | null;
  exiting: boolean;
  imageAttachments: Array<{
    index: number;
    mimeType: string;
    base64Data: string;
    source: 'clipboard' | 'file';
  }>;
  input: string;
  pastedChunks: Array<{ placeholder: string; text: string }>;
  jobsPickerExpandedId: string | null;
  jobsPickerIndex: number;
  jobsPickerOpen: boolean;

  jobsPickerReturnStatus?: string | null;
  modelPickerIndex: number;
  modelPickerOpen: boolean;
  modelPickerEfforts?: ProjectModelEfforts;
  reasoningEffort?: ReasoningEffort;

  shortcuts?: ShortcutOverrides;
  shortcutsOpen?: boolean;
  voice?: VoiceActivity | null;
  voiceEnabled?: boolean;
  voiceHint?: boolean;
  voiceMode?: VoiceMode;
  skillsPickerOpen?: boolean;
  skillsPickerIndex?: number;
  skillsPickerItems?: SkillsPickerItem[];

  transientStatus?: string | null;
  projectRoot: string;
  resumePickerFilter: string;
  resumePickerIndex: number;
  resumePickerOpen: boolean;
  resumePickerSessions: SessionMetadata[];
  sessionId: string;
  showSessionId: boolean;
  thinkingNotes: string[];
  thinkingTitle: string;

  turnMessages?: TurnMessage[];
  serverModels: ServerModelInfo[];
  status: string;
  sudoPrompt?: {
    command: string;
    passwordLength: number;
    prompt: string;
  } | null;
  userInputPrompt?: UserInputPromptState | null;
  todos: TodoDisplayItem[];
  tokenUsage: string;
  transcript: TranscriptEntry[];
  transcriptScrollOffset: number;
  workingTools: TranscriptEntryDraft[];
  queuedMessage: {
    body: string;
    imageAttachments: Array<{
      index: number;
      mimeType: string;
      base64Data: string;
      source: 'clipboard' | 'file';
    }>;
    pastedChunks: Array<{ placeholder: string; text: string }>;
  } | null;
}

const WORKING_CLOCK_ICON = '◷';
const BRAILLE_SPINNER_FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴'] as const;
const TODO_PANEL_MAX_ROWS = 12;
const TODO_IN_PROGRESS_COLOR = 'ansi256(214)';
const COMMAND_PREVIEW_LINES = 10;
const WORKING_TOOL_PREVIEW_ROWS = 3;
const TRANSCRIPT_DIFF_PREVIEW_LINES = 24;







const APPROVAL_PREVIEW_MAX_ROWS = 20;
const APPROVAL_PREVIEW_MIN_ROWS = 4;




const APPROVAL_OVERLAY_CHROME_ROWS = 11;





const APPROVAL_PADDING_CHROME_ROWS = 4;
const APPROVAL_PADDING_MIN_ROWS = 30;


const APPROVAL_SCROLLBAR_COLUMNS = 2;



const APPROVAL_ACCENT_COLOR = 'cyan';






const SUDO_PASSWORD_ASSURANCE =
  'The model never sees this. Your password goes straight to sudo on this ' +
  'computer, then is discarded - never sent to our servers, saved, or logged.';
const SUDO_ASSURANCE_COLOR = 'ansi256(248)';


const APPROVAL_SCROLL_STATUS_COLOR = 'ansi256(248)';
const APPROVAL_SCROLLBAR_THUMB = '█';
const APPROVAL_SCROLLBAR_TRACK = '░';
const THINKING_NOTE_PREVIEW_ROWS = 3;
const COMPOSER_INPUT_MAX_ROWS = 6;

const FOOTER_HINT_MIN_GAP = 2;


const FOOTER_HELP_HINT = '? for shortcuts';
const FOOTER_CANCEL_HINT = 'esc cancels turn';






const FOOTER_NOTIFICATIONS_ON = 'Notifications ON';
const FOOTER_NOTIFICATIONS_OFF = 'Notifications OFF';


export function footerNotificationHint(status: string | null | undefined): string {
  const text = String(status ?? '').trim();
  if (text === 'Notifications on') return FOOTER_NOTIFICATIONS_ON;
  if (text === 'Notifications off') return FOOTER_NOTIFICATIONS_OFF;
  return '';
}

const OVERLAY_PANEL_MAX_WIDTH = 86;

function voiceTitle(state: ShellState, at = Date.now()): TuiLine | null {
  const activity = state.voice;
  if (!activity) return null;
  const muted = { color: mutedColor() };
  if (activity.phase === 'warmup') return line(span(' keep holding… ', muted));
  if (activity.phase === 'starting') return line(span(' ○ starting… ', muted));
  if (activity.phase === 'transcribing') {
    return line(span(` ${voiceSpinner(activity.tick)} `, { color: 'cyan' }), span('transcribing… ', muted));
  }
  const pulse = Math.floor(at / 500) % 2 === 0;
  return line(
    span(' ● ', { color: 'red', bold: pulse, dim: !pulse }),
    span(`${voiceClock(activity, at)}  `, muted),
    ...voiceWave(activity.levels).map((glyph, index) => span(glyph, { color: VOICE_GRADIENT[index] })),
    span('  listening… ', muted),
  );
}

function voiceCursor(state: ShellState, at = Date.now()): TuiSpan | null {
  const activity = state.voice;
  if (!activity || activity.phase !== 'recording') return null;
  const level = activity.levels[activity.levels.length - 1] ?? 0;
  return span(voiceLevelGlyph(level), { color: VOICE_GRADIENT[Math.floor(at / 150) % VOICE_GRADIENT.length] });
}







const USER_INPUT_PANEL_MAX_WIDTH = 120;
const OVERLAY_PANEL_MARGIN_LINES = 2;


const OVERLAY_PANEL_MARGIN_MIN_ROWS = 30;
const OVERLAY_BORDER_COLOR = 'yellow';
const USER_INPUT_BORDER_COLOR = 'cyan';
const OVERLAY_WARNING_COLOR = 'ansi256(208)';
const MODEL_PICKER_PANEL_MAX_WIDTH = 144;
const MODEL_PICKER_PANEL_MARGIN_LINES = 2;
const MODEL_PICKER_BORDER_COLOR = 'cyan';
const MODEL_PICKER_ACCENT_COLOR = 'cyan';
const MODEL_PICKER_LOCKED_COLOR = 'ansi256(247)';
const MODEL_PICKER_META_INDENT = '     ';





const COMPOSER_MARKER_PATTERN = /\[Image #\d+\]|\[Pasted Text: [^\]\n]*\]/g;









function composerMarkerMask(text: string): boolean[] {
  const mask = new Array<boolean>(text.length).fill(false);
  for (const match of text.matchAll(COMPOSER_MARKER_PATTERN)) {
    const start = match.index ?? 0;
    for (let offset = start; offset < start + match[0].length; offset += 1) {
      mask[offset] = true;
    }
  }
  return mask;
}






function composerRowSpans(
  text: string,
  mask: readonly boolean[],
  cursorCol: number | null,
  dim: readonly boolean[] = [],
  cursorSpan: TuiSpan | null = null,
): TuiSpan[] {
  const spans: TuiSpan[] = [];
  const push = (value: string, marker: boolean, cursor: boolean, faded = false) => {
    if (!value) return;
    spans.push(
      span(value, {
        ...(marker ? { color: 'cyan' } : faded ? { color: mutedColor() } : {}),
        ...(cursor ? { inverse: true } : {}),
      }),
    );
  };
  let cut = 0;
  const flushTo = (end: number) => {
    while (cut < end) {
      const marker = mask[cut] ?? false;
      const faded = dim[cut] ?? false;
      let runEnd = cut + 1;
      while (runEnd < end && (mask[runEnd] ?? false) === marker && (dim[runEnd] ?? false) === faded) runEnd += 1;
      push(text.slice(cut, runEnd), marker, false, faded);
      cut = runEnd;
    }
  };
  if (cursorCol === null) {
    flushTo(text.length);
    return spans;
  }
  flushTo(Math.min(cursorCol, text.length));
  if (cursorSpan && cursorCol >= text.length) spans.push(cursorSpan);
  else push(text[cursorCol] ?? ' ', mask[cursorCol] ?? false, true);
  cut = Math.min(cursorCol + 1, text.length);
  flushTo(text.length);
  return spans;
}

function buildComposerInputLines(
  input: string,
  cursor: number,
  promptLabel: string,
  placeholder: string,
  width: number,
  { dim, cursorSpan = null }: { dim?: [number, number]; cursorSpan?: TuiSpan | null } = {},
): TuiLine[] {
  if (!input) {
    return [
      line(
        span(promptLabel, { color: 'cyan' }),
        cursorSpan ?? span(' ', { inverse: true }),
        span(placeholder, { color: mutedColor() }),
      ),
    ];
  }

  const labelWidth = promptLabel.length;
  const inputWidth = Math.max(1, width - labelWidth);
  const { cursorCol, cursorRow, rows } = splitComposerInput(
    input,
    cursor,
    inputWidth,
  );
  const firstRow = Math.min(
    Math.max(cursorRow - COMPOSER_INPUT_MAX_ROWS + 1, 0),
    Math.max(rows.length - COMPOSER_INPUT_MAX_ROWS, 0),
  );




  const rowOffsets: number[] = [];
  let consumed = 0;
  for (const row of rows) {
    rowOffsets.push(consumed);
    consumed += row.length;
  }
  const mask = composerMarkerMask(rows.join(''));
  const rowsOffset = (offset: number) => offset - (input.slice(0, offset).match(/[\r\n]/g)?.length ?? 0);
  const [dimStart, dimEnd] = dim ? [rowsOffset(dim[0]), rowsOffset(dim[1])] : [0, 0];
  const dimMask = dim
    ? Array.from({ length: consumed }, (_, index) => index >= dimStart && index < dimEnd)
    : [];

  return rows
    .slice(firstRow, firstRow + COMPOSER_INPUT_MAX_ROWS)
    .map((text, index) => {
      const absoluteRow = firstRow + index;
      const rowStart = rowOffsets[absoluteRow] ?? 0;
      const label =
        index === 0
          ? span(promptLabel, { color: 'cyan' })
          : span(' '.repeat(labelWidth));
      return line(
        label,
        ...composerRowSpans(
          text,
          mask.slice(rowStart, rowStart + text.length),
          absoluteRow === cursorRow ? cursorCol : null,
          dimMask.slice(rowStart, rowStart + text.length),
          cursorSpan,
        ),
      );
    });
}

function getEntryColor(kind: TranscriptKind): string {
  switch (kind) {
    case 'assistant':
    case 'diff':
      return 'green';
    case 'error':
      return 'red';
    case 'system':
      return 'yellow';
    case 'tool':
      return 'blue';
    case 'update':
      return 'green';
    case 'user':
      return 'cyan';
  }
}

function diffLineColor(kind: 'add' | 'context' | 'hunk' | 'remove'): string {
  switch (kind) {
    case 'add':
      return 'green';
    case 'remove':
      return 'red';
    case 'hunk':
      return 'cyan';
    case 'context':
      return 'gray';
  }
}

function diffLinePrefix(kind: 'add' | 'context' | 'hunk' | 'remove'): string {
  switch (kind) {
    case 'add':
      return '+';
    case 'remove':
      return '-';
    case 'hunk':
      return '@@';
    case 'context':
      return ' ';
  }
}










export function fitLine(content: string, maxWidth: number): string {
  if (maxWidth <= 0) return '';
  if (displayWidth(content) <= maxWidth) return content;
  if (maxWidth === 1) return '…';
  return `${sliceToWidth(content, maxWidth - 1)}…`;
}

export function formatPromptDirectoryLabel(
  projectRoot: string,
  homeDir = process.env.HOME ?? '',
): string {
  const trimmed = String(projectRoot ?? '').trim();
  if (!trimmed) return '.';
  const normalizedHome = String(homeDir ?? '').trim().replace(/\/+$/, '');
  if (normalizedHome && trimmed === normalizedHome) return '~';
  if (normalizedHome && trimmed.startsWith(`${normalizedHome}/`)) {
    return `~/${trimmed.slice(normalizedHome.length + 1)}`;
  }
  return trimmed;
}

export function formatPromptSessionIdLabel(
  showSessionId: boolean,
  sessionId: string,
): string {
  return showSessionId ? String(sessionId ?? '').trim() : '';
}

export { getSlashCommandSuggestions };

function formatModelLabel(modelId: number, serverModels: ServerModelInfo[]): string {
  return serverModels.find((model) => model.id === modelId)?.label ?? 'Unknown model';
}




function pickerModelLabel(modelId: number, serverModels: ServerModelInfo[]): string {
  return formatModelLabel(modelId, serverModels).replace(/\s*\([^)]*\)\s*$/, '');
}

function filterResumeSessions(
  sessions: SessionMetadata[],
  filter: string,
  serverModels: ServerModelInfo[],
): SessionMetadata[] {
  const q = filter.trim().toLowerCase();
  if (!q) return sessions;
  return sessions.filter((s) => {
    const branch = (s.branch ?? '').toLowerCase();
    const model = formatModelLabel(s.modelId, serverModels).toLowerCase();
    const conv = s.lastUserMessage.toLowerCase();
    return branch.includes(q) || model.includes(q) || conv.includes(q);
  });
}

function formatRelativeTime(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}








const TODO_IN_PROGRESS_FRAMES = [
  '\u25CB',
  '\u25D4',
  '\u25D1',
  '\u25D5',
  '\u25CF',
] as const;

const TODO_IN_PROGRESS_STATIC_GLYPH = '\u25D1';





export const TODO_IN_PROGRESS_STEP_MS = 1_500;

export function todoProgressTick(nowMs: number): number {
  return Math.floor(nowMs / TODO_IN_PROGRESS_STEP_MS);
}

function todoInProgressGlyph(progressTick: number | null): string {
  if (progressTick === null) return TODO_IN_PROGRESS_STATIC_GLYPH;
  const index =
    ((progressTick % TODO_IN_PROGRESS_FRAMES.length) +
      TODO_IN_PROGRESS_FRAMES.length) %
    TODO_IN_PROGRESS_FRAMES.length;
  return TODO_IN_PROGRESS_FRAMES[index]!;
}

function todoItemLine(
  item: TodoDisplayItem,
  width: number,
  progressTick: number | null = null,
): TuiLine {
  const text = fitLine(item.text, Math.max(8, width - 5));
  if (item.status === 'completed') {
    return line(
      span('  ✔ ', { color: 'green' }),
      span(text, mutedStyle()),
    );
  }
  if (item.status === 'in_progress') {
    return line(
      span(`  ${todoInProgressGlyph(progressTick)} `, {
        color: TODO_IN_PROGRESS_COLOR,
      }),
      span(text, { color: TODO_IN_PROGRESS_COLOR, bold: true }),
    );
  }
  return line(
    span('  ○ ', { color: mutedColor() }),



    isDarkTerminalBackground()
      ? span(text, { color: mutedColor() })
      : span(text),
  );
}










export interface TurnMessage {
  id: number;
  text: string;
  state: 'queued' | 'sending' | 'delivered';

  note?: string;
}

const TURN_MESSAGE_PANEL_MAX_ROWS = 6;

const TURN_MESSAGE_LABEL: Record<TurnMessage['state'], string> = {
  queued: 'queued',
  sending: 'Processing . . .',
  delivered: 'delivered',
};

function turnMessageLine(
  message: TurnMessage,
  width: number,
  progressTick: number | null,
): TuiLine {






  const DECORATION = 6;
  const budget = Math.max(1, width - DECORATION);
  const preferredLabel = Math.max(
    ...Object.values(TURN_MESSAGE_LABEL).map((value) => displayWidth(value)),
  );


  const labelWidth = Math.min(
    Math.max(1, Math.floor(budget / 2)),
    Math.max(preferredLabel, displayWidth(message.note ?? '')),
  );
  const label = fitLine(
    message.note ?? TURN_MESSAGE_LABEL[message.state],
    labelWidth,
  );
  const textWidth = Math.max(1, budget - labelWidth);
  const text = padToWidth(fitLine(`"${message.text}"`, textWidth), textWidth);
  if (message.state === 'delivered') {
    return line(
      span('  ● ', { color: 'green' }),
      span(text, { color: 'gray', dim: true }),
      span(`  ${label}`, { color: 'green' }),
    );
  }
  if (message.state === 'sending') {
    return line(
      span(`  ${todoInProgressGlyph(progressTick)} `, {
        color: TODO_IN_PROGRESS_COLOR,
      }),
      span(text, { color: TODO_IN_PROGRESS_COLOR, bold: true }),
      span(`  ${label}`, { color: TODO_IN_PROGRESS_COLOR }),
    );
  }
  return line(
    span('  ○ ', { color: 'cyan' }),
    span(text, { color: 'cyan' }),
    span(`  ${label}`, { color: 'gray' }),
  );
}

export function buildTurnMessageLines(
  messages: readonly TurnMessage[],
  width: number,
  progressTick: number | null = null,
): TuiLine[] {
  if (messages.length === 0) return [];
  const lines: TuiLine[] = [
    line(span('Your messages', { color: 'cyan', bold: true })),
  ];


  const visible = messages.slice(-(TURN_MESSAGE_PANEL_MAX_ROWS - 1));
  const hidden = messages.length - visible.length;
  if (hidden > 0) {
    lines.push(
      line(span(`  ● ${hidden} earlier`, { color: 'gray', dim: true })),
    );
  }
  for (const message of visible) {
    lines.push(turnMessageLine(message, width, progressTick));
  }
  return lines;
}

export function formatTodoProgress(items: TodoDisplayItem[]): string {
  const done = items.filter((item) => item.status === 'completed').length;
  return `${done}/${items.length} done`;
}




export function renderTodoListLines(
  items: TodoDisplayItem[],
  width: number,
  { header = false, progressTick = null }: {
    header?: boolean;

    progressTick?: number | null;
  } = {},
): TuiLine[] {
  if (items.length === 0) return [];
  const lines: TuiLine[] = [];
  if (header) {
    lines.push(
      line(
        span('To-dos', { color: 'cyan', bold: true }),
        span(` · ${formatTodoProgress(items)}`, { color: mutedColor() }),
      ),
    );
  }


  const itemRowBudget = TODO_PANEL_MAX_ROWS - (header ? 1 : 0);
  let collapsedDone = 0;
  if (items.length > itemRowBudget) {
    const over = items.length - (itemRowBudget - 1);
    let leadingDone = 0;
    while (
      leadingDone < items.length &&
      items[leadingDone]!.status === 'completed'
    ) {
      leadingDone += 1;
    }
    collapsedDone = Math.min(over, leadingDone);
  }
  if (collapsedDone > 0) {
    lines.push(
      line(
        span('  ✔ ', { color: 'green' }),
        span(`${collapsedDone} completed`, mutedStyle()),
      ),
    );
  }
  const remaining = items.slice(collapsedDone);
  const budget = itemRowBudget - (collapsedDone > 0 ? 1 : 0);
  const visible =
    remaining.length > budget ? remaining.slice(0, budget - 1) : remaining;
  for (const item of visible) {
    lines.push(todoItemLine(item, width, progressTick));
  }
  if (remaining.length > visible.length) {
    lines.push(
      plainLine(
        `  … +${remaining.length - visible.length} more`,
        mutedStyle(),
      ),
    );
  }
  return lines;
}

function bulletedBodyLines(body: string, width: number, kind: TranscriptKind): TuiLine[] {
  const color = getEntryColor(kind);
  if (!body) return [line(span('●', { color }))];
  const bodyLines = renderFormattedBodyLines(body, width, kind);
  const first = bodyLines[0];
  if (first && first.spans[0]?.text === '  ') {
    return [{ spans: [span('● ', { color }), ...first.spans.slice(1)] }, ...bodyLines.slice(1)];
  }
  return [line(span('●', { color })), ...bodyLines];
}

function renderUpdateEntryLines(
  entry: TranscriptEntry | TranscriptEntryDraft,
  width: number,
): TuiLine[] {
  const body = entry.body.trim();
  const lines: TuiLine[] = body ? bulletedBodyLines(body, width, 'update') : [];
  if (lines.length > 0 && (entry.steps || entry.commands?.length || entry.moreCommands)) {
    lines.push(plainLine(''));
  }
  if (entry.steps) {
    for (const row of wrapText(entry.steps, Math.max(1, width - 2))) {
      lines.push(plainLine(`  ${row}`, mutedStyle()));
    }
  }
  for (const command of entry.commands ?? []) {
    const style = command.failed ? { color: 'yellow' } : mutedStyle();
    lines.push(
      line(
        span('  $ ', mutedStyle()),
        span(fitLine(command.text, Math.max(8, width - 4)), style),
      ),
    );
  }
  if (entry.moreCommands) {
    lines.push(
      plainLine(
        `  + ${entry.moreCommands} more ${entry.moreCommands === 1 ? 'command' : 'commands'}`,
        mutedStyle(),
      ),
    );
  }
  return lines;
}

export function renderTranscriptEntryLines(
  entry: TranscriptEntry | TranscriptEntryDraft,
  width: number,
): TuiLine[] {
  if (entry.kind === 'update') return renderUpdateEntryLines(entry, width);
  const color = getEntryColor(entry.kind);
  const answer = entry.kind === 'assistant' && entry.title === 'Response' && !entry.preformatted;
  const lines: TuiLine[] = answer
    ? bulletedBodyLines(entry.body.trim(), width, entry.kind)
    : [line(span('● ', { color }), span(entry.title, { color, bold: true }))];
  if (!answer) {
    lines.push(
      ...(entry.preformatted
        ? renderPreformattedBodyLines(entry.body, width, entry.kind)
        : renderFormattedBodyLines(entry.body, width, entry.kind)),
    );
  }
  if (entry.diffPreview) {
    lines.push(...renderDiffPreviewLines(entry.diffPreview, width));
  }
  if (entry.todoList && entry.todoList.length > 0) {
    lines.push(...renderTodoListLines(entry.todoList, width));
  }
  if (entry.note) lines.push(plainLine(`  ${entry.note}`, { color: 'gray' }));
  return lines;
}







const transcriptEntryLineCache = new WeakMap<
  TranscriptEntry,
  Map<number, TuiLine[]>
>();



const MAX_CACHED_TRANSCRIPT_WIDTHS = 2;

function cachedTranscriptEntryLines(
  entry: TranscriptEntry,
  width: number,
): TuiLine[] {
  let byWidth = transcriptEntryLineCache.get(entry);
  if (!byWidth) {
    byWidth = new Map();
    transcriptEntryLineCache.set(entry, byWidth);
  }
  const cached = byWidth.get(width);
  if (cached) return cached;
  const lines = renderTranscriptEntryLines(entry, width);
  if (byWidth.size >= MAX_CACHED_TRANSCRIPT_WIDTHS) {

    const oldest = byWidth.keys().next().value;
    if (oldest !== undefined) byWidth.delete(oldest);
  }
  byWidth.set(width, lines);
  return lines;
}




function renderDiffPreviewLines(
  preview: DiffPreviewModel,
  width: number,
  maxDiffLines = TRANSCRIPT_DIFF_PREVIEW_LINES,
  { summary = false }: { summary?: boolean } = {},
): TuiLine[] {
  const lines: TuiLine[] = [];
  if (summary) {
    lines.push(
      plainLine(
        `  Added ${preview.added} line${preview.added === 1 ? '' : 's'}, removed ${preview.removed} line${preview.removed === 1 ? '' : 's'}`,
        { color: 'gray' },
      ),
    );
  }
  const shown = preview.lines.slice(0, maxDiffLines);
  const numberWidth = Math.max(
    0,
    ...shown.map((diffLine) => (diffLine.lineNumber == null ? 0 : String(diffLine.lineNumber).length)),
  );
  const pad = numberWidth ? `  ${''.padStart(numberWidth)}` : ' ';
  const gutter = (value: number | null) =>
    span(
      numberWidth ? `  ${(value == null ? '' : String(value)).padStart(numberWidth)} ` : '  ',
      mutedStyle(),
    );
  let sawChange = false;
  for (const diffLine of shown) {
    if (diffLine.kind === 'hunk') {
      if (/^@@ -\d+(?:,\d+)? \+\d+(?:,\d+)? @@/.test(diffLine.content)) {
        if (sawChange) lines.push(line(span(`${pad} ⋮`, mutedStyle())));
      } else {
        const note = diffLine.content.replace(/^@@\s*|\s*@@$/g, '').trim();
        if (note) lines.push(line(span(`${pad}   ${note}`, mutedStyle())));
      }
      continue;
    }
    sawChange = true;
    const color = diffLineColor(diffLine.kind);
    lines.push(
      line(
        gutter(diffLine.lineNumber),
        span(`${diffLinePrefix(diffLine.kind)} `, { color }),
        span(fitLine(diffLine.content || ' ', Math.max(8, width - (numberWidth ? numberWidth + 5 : 4))), { color }),
      ),
    );
  }
  const hidden = preview.lines.slice(maxDiffLines).filter((diffLine) => diffLine.kind !== 'hunk').length;
  if (hidden > 0) {
    lines.push(line(span(`${pad} … +${hidden} more ${hidden === 1 ? 'line' : 'lines'}`, mutedStyle())));
  }
  return lines;
}

function tokenUsageLines(usage: string): TuiLine[] {
  const match = usage.match(
    /^Session tokens • in ([^•]+) • out ([^•]+)(?: • think ([^•]+))? • cache ([^•]+)(?: • write ([^•]+))?$/,
  );
  if (!match) {
    return [plainLine(usage, { color: 'cyan' })];
  }
  const spans = [
    span('Tokens', { color: 'cyan', bold: true }),
    span(' In ', { color: 'gray' }),
    span(match[1]?.trim() ?? '', { color: 'green' }),
    span(' Out ', { color: 'gray' }),
    span(match[2]?.trim() ?? '', { color: 'magenta' }),
  ];
  if (match[3]) {
    spans.push(span(' Think ', { color: 'gray' }), span(match[3].trim(), { color: 'magenta' }));
  }
  spans.push(span(' Cache ', { color: 'gray' }), span(match[4]?.trim() ?? '', { color: 'yellow' }));
  if (match[5]) {
    spans.push(span(' Write ', { color: 'gray' }), span(match[5].trim(), { color: 'yellow' }));
  }
  return [line(...spans)];
}


export const AGENT_MODE_LOCKED_STATUS = 'Mode locked while the agent is working';





function footerTransientStatus(
  status: string | null,
): { color: string; text: string; icon: string } | null {
  const text = String(status ?? '').trim();
  if (!text) return null;
  if (text === AGENT_MODE_LOCKED_STATUS) {
    return { color: 'yellow', text, icon: '!' };
  }
  if (text === 'Copied selection' || text === 'Copied link' || text === 'Copied path') {
    return { color: 'green', text, icon: '✓' };
  }
  if (text === 'Opened link') {
    return { color: 'cyan', text, icon: '↗' };
  }
  if (text === 'Could not open link' || text === 'Clipboard has no text to paste') {
    return { color: 'yellow', text, icon: '!' };
  }
  return null;
}

function backgroundJobIndicatorSpans(state: ShellState): TuiSpan[] {
  const runningCount = (state.backgroundJobs ?? []).filter(
    (job) => job.status === 'running',
  ).length;
  if (runningCount === 0) return [];
  const noun = runningCount === 1 ? 'shell' : 'shells';



  const hint = state.busy
    ? ` · ${shortcutLabel('backgroundJobs', state.shortcuts).toLowerCase()}`
    : ' · /jobs';
  return [
    span('   ', { color: 'gray', dim: true }),
    span(`● ${runningCount} ${noun} running`, { color: 'green', bold: true }),
    span(hint, { color: 'gray', dim: true }),
  ];
}




function todoIndicatorSpans(state: ShellState): TuiSpan[] {
  if (state.busy) return [];
  const items = state.todos ?? [];
  if (items.length === 0) return [];
  const done = items.filter((item) => item.status === 'completed').length;
  if (done >= items.length) return [];
  return [
    span('   ', { color: 'gray', dim: true }),
    span(`◐ ${done}/${items.length} to-dos`, {
      color: TODO_IN_PROGRESS_COLOR,
      bold: true,
    }),
  ];
}


function composerFooterRightHints(state: ShellState): string[] {


  const cancelHint =
    state.busy && !state.queuedMessage && !state.userInputPrompt
      ? FOOTER_CANCEL_HINT
      : '';


  const helpHint = shortcutsPanelAvailable(state) ? FOOTER_HELP_HINT : '';


  const notifyHint = footerNotificationHint(state.transientStatus);
  const join = (...parts: string[]) => parts.filter(Boolean).join('  ·  ');
  const tiers: string[] = [];
  if (notifyHint) {
    tiers.push(join(cancelHint, notifyHint, helpHint));
    tiers.push(join(notifyHint, helpHint));
    tiers.push(join(cancelHint, notifyHint));
    tiers.push(notifyHint);
  }
  if (cancelHint && helpHint) tiers.push(`${cancelHint}  ·  ${helpHint}`);

  if (cancelHint) tiers.push(cancelHint);
  if (helpHint) tiers.push(helpHint);
  tiers.push('');

  return tiers.filter((tier, index) => tiers.indexOf(tier) === index);
}












export function fitComposerFooterRow({
  modeLabels,
  modeLabelFallback,
  cycleHint,
  rightHints,
  leadWidth,
  tailWidth,
  contentWidth,
}: {
  modeLabels: string[];
  modeLabelFallback: string;
  cycleHint: string;
  rightHints: string[];

  leadWidth: number;

  tailWidth: number;
  contentWidth: number;
}): { modeLabel: string; cycleHint: string; rightHint: string; gap: number } {
  const candidates = rightHints.flatMap((rightHint) =>
    (cycleHint ? [cycleHint, ''] : ['']).flatMap((cycle) =>
      modeLabels.map((modeLabel) => ({ modeLabel, cycleHint: cycle, rightHint })),
    ),
  );


  const hasTail = (rightHint: string) => Boolean(rightHint) || tailWidth > 0;
  const rowWidth = (
    choice: { modeLabel: string; cycleHint: string; rightHint: string },
    gap: number,
  ) =>
    leadWidth +
    displayWidth(choice.modeLabel) +
    displayWidth(choice.cycleHint) +
    (hasTail(choice.rightHint) ? gap : 0) +
    displayWidth(choice.rightHint) +
    tailWidth;
  const chosen =
    candidates.find(
      (choice) => rowWidth(choice, FOOTER_HINT_MIN_GAP) <= contentWidth,
    ) ?? { modeLabel: modeLabelFallback, cycleHint: '', rightHint: '' };



  const gap = hasTail(chosen.rightHint)
    ? Math.max(FOOTER_HINT_MIN_GAP, contentWidth - rowWidth(chosen, 0))
    : 0;
  return { ...chosen, gap };
}

function planSpans(plan: ShellState['plan']): TuiSpan[] {
  if (plan === 'lite') return [span(' Lite', { color: 'cyan', bold: true })];
  if (plan === 'plus') return [span(' Plus', { color: 'cyan', bold: true })];
  if (plan === 'pro') return [span(' Pro', { color: 'ansi256(178)', bold: true })];
  if (plan === 'ultra') return [span(' Ultra', { color: 'ansi256(178)', bold: true })];
  return [];
}

function composerFooterLines(state: ShellState, contentWidth: number): TuiLine[] {
  const visibleSessionId = formatPromptSessionIdLabel(
    state.showSessionId,
    state.sessionId,
  );
  const transientStatus = footerTransientStatus(state.transientStatus ?? null);
  const lines: TuiLine[] = [
    line(
      span('TheGitAI', { color: 'cyan', bold: true }),
      ...planSpans(state.plan),
      span(' • ', { color: 'gray', dim: true }),
      span(formatPromptDirectoryLabel(state.projectRoot), { color: 'cyan' }),
      ...(transientStatus
        ? [
            span('   ', { color: 'gray', dim: true }),
            span(transientStatus.text, {
              color: transientStatus.color,
              bold: true,
            }),
            span(` ${transientStatus.icon}`, {
              color: transientStatus.color,
              bold: true,
            }),
          ]
        : []),
      ...(visibleSessionId
        ? [span(`   ${visibleSessionId}`, { color: 'gray', dim: true })]
        : []),
      ...backgroundJobIndicatorSpans(state),
      ...todoIndicatorSpans(state),
    ),
    plainLine(''),
  ];
  if (state.exitConfirmUntil != null) {
    lines.push(
      plainLine(state.status || 'Press Ctrl+C again to quit.', {
        color: 'red',
        bold: true,
      }),
    );
    return lines;
  }
  const tokenUsageText = state.tokenUsage || formatClientTokenUsage(null);
  lines.push(
    ...composerFooterModeLines(
      state,
      contentWidth,
      formatModelLabel(state.currentModelId, state.serverModels),
      tokenUsageText
        ? displayWidth(tokenUsageText) + FOOTER_USAGE_SEPARATOR.length
        : 0,
      tokenUsageText
        ? [
            span(FOOTER_USAGE_SEPARATOR, mutedStyle()),
            span(tokenUsageText, { color: 'cyan' }),
          ]
        : [],
    ),
  );
  return lines;
}

function composerFooterModeLines(
  state: ShellState,
  contentWidth: number,
  modelLabel: string,
  usageWidth: number,
  usageSpans: TuiSpan[],
): TuiLine[] {
  const effort = REASONING_EFFORT_LABELS[state.reasoningEffort ?? 'default'];
  const onAuto = state.serverModels.some((model) => model.id === state.currentModelId && model.auto);
  const effortText = onAuto ? '' : ` · ${effort} effort`;
  const modeLabels = agentModeLabelTiers(state.agentMode).map((label) => `Mode: ${label}`);
  const modeWidth = displayWidth(modeLabels[0]!);
  const separateUsage = usageWidth > 0 && modeWidth + usageWidth > contentWidth;
  const tailWidth = separateUsage ? 0 : usageWidth;
  const canCancel = state.busy && !state.queuedMessage && !state.userInputPrompt;
  const feedbackHints = [canCancel ? FOOTER_CANCEL_HINT : '', footerNotificationHint(state.transientStatus)].filter(Boolean);
  const feedback = feedbackHints.join('  ·  ');
  const feedbackWidth = feedback ? displayWidth(feedback) + FOOTER_HINT_MIN_GAP : 0;
  const combined = displayWidth(modelLabel + effortText) + FOOTER_MODEL_SEPARATOR.length + modeWidth + tailWidth + feedbackWidth <= contentWidth;
  const modelText = combined ? modelLabel : fitModelLabel(modelLabel, contentWidth - displayWidth(effortText));
  const modelSpans = [
    span(modelText, { color: 'cyan' }),
    span(effortText, { bold: true }),
  ];
  const row = fitComposerFooterRow({
    modeLabels,
    modeLabelFallback: `Mode: ${agentModeShortLabel(state.agentMode)}`,
    cycleHint: state.busy
      ? ''
      : ` (${shortcutLabel('cycleMode', state.shortcuts).toLowerCase()} to cycle)`,
    rightHints: composerFooterRightHints(state),
    leadWidth: combined ? displayWidth(modelLabel + effortText) + FOOTER_MODEL_SEPARATOR.length : 0,
    tailWidth,
    contentWidth,
  });
  const remainingHints = feedbackHints.filter((hint) => !row.rightHint.includes(hint));
  const remainingFeedback = remainingHints.join('  ·  ');
  const feedbackLines = !remainingFeedback ? []
    : displayWidth(remainingFeedback) <= contentWidth ? [remainingFeedback]
      : remainingHints.flatMap((hint) => wrapText(hint, contentWidth));
  const footerMuted = mutedStyle();
  const modeLine = line(
    ...(combined ? [...modelSpans, span(FOOTER_MODEL_SEPARATOR, footerMuted)] : []),
    span(row.modeLabel, {
      color: agentModeColor(state.agentMode),
      bold: state.agentMode === 'auto-accept',
    }),
    ...(row.cycleHint ? [span(row.cycleHint, footerMuted)] : []),
    ...(row.gap ? [span(' '.repeat(row.gap), footerMuted)] : []),
    ...(row.rightHint ? [span(row.rightHint, footerMuted)] : []),
    ...(separateUsage ? [] : usageSpans),
  );
  return [
    ...(combined ? [] : [line(...modelSpans)]),
    modeLine,
    ...feedbackLines.map((text) => plainLine(text, footerMuted)),
    ...(separateUsage ? wrapText(usageSpans.slice(1).map((part) => part.text).join(''), contentWidth).map((text) => plainLine(text, { color: 'cyan' })) : []),
  ];
}


const FOOTER_USAGE_SEPARATOR = '  ';


const FOOTER_MODEL_SEPARATOR = '   ';

export function formatJobElapsed(elapsedMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const minutes = Math.floor(totalSeconds / 60);
  if (minutes < 60) {
    return `${minutes}m${String(totalSeconds % 60).padStart(2, '0')}s`;
  }
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}m`;
}

function backgroundJobPreviewLines(
  job: BackgroundJobDisplay,
  maxTailLines: number,
): string[] {
  const lines: string[] = [];
  const first = String(job.firstOutputLine ?? '').trim();
  if (first) {
    lines.push(first);
  }
  for (const outputLine of (job.tailLines ?? []).slice(-maxTailLines)) {
    const trimmed = String(outputLine ?? '').trim();
    if (!trimmed) continue;
    if (lines.length === 1 && trimmed === first) continue;
    lines.push(trimmed);
  }
  return lines;
}

function jobStatusDescriptor(
  job: BackgroundJobDisplay,
  nowMs: number,
): { glyph: string; color: string; text: string } {
  const ran = formatJobElapsed((job.endedAt ?? (nowMs > 0 ? nowMs : Date.now())) - job.startedAt);
  if (job.status === 'running') {
    return { glyph: '●', color: 'green', text: `running · ${ran}` };
  }
  if (job.status === 'killed') {
    return { glyph: '■', color: 'gray', text: `killed · ran ${ran}` };
  }
  if (job.status === 'error') {
    return { glyph: '✖', color: 'red', text: 'failed to start' };
  }
  return job.exitCode === 0
    ? { glyph: '✓', color: 'green', text: `exited (0) · ran ${ran}` }
    : { glyph: '✖', color: 'red', text: `exited (${job.exitCode ?? 1}) · ran ${ran}` };
}


const JOBS_PICKER_CHROME_ROWS = 2;

const JOBS_PICKER_MIN_ROWS = 8;

function buildJobsPickerLines(
  state: ShellState,
  width: number,
  height: number,
  nowMs: number,
): TuiLine[] {
  const jobs = state.backgroundJobs ?? [];




  const bodyBudget = Math.max(1, height - JOBS_PICKER_CHROME_ROWS);
  const lines: TuiLine[] = [
    plainLine('Background jobs', { color: 'cyan', bold: true }),
  ];
  if (jobs.length === 0) {
    lines.push(plainLine('No background jobs in this session.', { color: 'gray' }));
  }


  let start = 0;
  let visible = jobs;
  if (jobs.length > bodyBudget) {
    start = Math.min(
      Math.max(0, state.jobsPickerIndex - Math.floor(bodyBudget / 2)),
      jobs.length - bodyBudget,
    );
    visible = jobs.slice(start, start + bodyBudget);
    if (start > 0) {
      lines.push(plainLine(`  … ${start} newer`, { color: 'gray', dim: true }));
    }
  }


  const detailBudget = Math.max(0, bodyBudget - visible.length - (start > 0 ? 1 : 0));
  for (const [offset, job] of visible.entries()) {
    const index = start + offset;
    const selected = index === state.jobsPickerIndex;
    const expanded = state.jobsPickerExpandedId === job.id;
    const { glyph, color, text } = jobStatusDescriptor(job, nowMs);
    lines.push(
      line(
        span(selected ? '› ' : '  ', { color: selected ? 'cyan' : 'gray' }),
        span(`${glyph} `, { color }),
        span(job.id.padEnd(6), { color: selected ? 'cyan' : undefined, bold: selected }),
        span(` ${truncate(job.command, Math.max(12, width - 34)).padEnd(Math.max(12, Math.min(40, width - 34)))}`, {
          color: selected ? 'cyan' : undefined,
          bold: selected,
        }),
        span(` ${text}`, { color: 'gray' }),
      ),
    );
    if (expanded) {
      const allDetail = (job.detailLines ?? []).length
        ? job.detailLines ?? []
        : backgroundJobPreviewLines(job, 3);
      const detailLines = allDetail.slice(-detailBudget);
      if (detailBudget > 0 && detailLines.length === 0) {
        lines.push(plainLine('    (no output captured)', { color: 'gray' }));
      } else {
        for (const outputLine of detailLines) {
          lines.push(
            line(
              span('    │ ', { color: 'gray', dim: true }),
              span(truncate(outputLine, Math.max(8, width - 8)), {
                color: 'gray',
                dim: true,
              }),
            ),
          );
        }
      }
    }
  }
  const remaining = jobs.length - (start + visible.length);
  if (remaining > 0) {
    lines.push(plainLine(`  … ${remaining} older`, { color: 'gray', dim: true }));
  }
  lines.push(
    plainLine('↑/↓ move    enter expand/collapse    k kill    esc close', {
      color: 'gray',
    }),
  );
  return lines;
}

export const THINKING_FALLBACK_PHRASES = [
  'Working out where to start...',
  'Deciding what comes first...',
  'Lining up the pieces...',
  'Untangling the details...',
  'Deciding what not to touch...',
  'Checking what this would break...',
  'Choosing the smaller change...',
  'Picking the least clever option...',
  'Resisting the obvious answer...',
  'Trying the boring explanation first...',
  'Checking whether the assumption holds...',
  'Asking what would have to be true...',
  'Reading it the way the machine would...',
  'Testing the story against the code...',
  'Working out what actually changed...',
  'Finding the smallest thing that explains it...',
  'Looking for the part that is not settled yet...',
  'Making sure this is the simple version...',
] as const;

export function pickThinkingFallbackPhrase(): string {
  const index = Math.floor(Math.random() * THINKING_FALLBACK_PHRASES.length);
  return THINKING_FALLBACK_PHRASES[index]!;
}




function withProgressEllipsis(title: string): string {
  const text = title.trim();
  if (!text) return text;
  return /(?:\.\.\.|…)$/.test(text) ? text : `${text}...`;
}

function frameHoliday(nowMs: number): HolidayLook | null {
  return nowMs > 0 ? holidayLook(new Date(nowMs)) : null;
}

export function holidaySceneShown(state: ShellState, nowMs: number): HolidayLook | null {
  const unused = !state.busy && state.transcript.every((entry) => entry.kind === 'system');
  return unused ? frameHoliday(nowMs) : null;
}

function thinkingHeaderLine(
  spinnerFrame: number,
  title: string,
  width: number,
): TuiLine {
  const spinner = `${BRAILLE_SPINNER_FRAMES[spinnerFrame % BRAILLE_SPINNER_FRAMES.length]!} `;
  const decorated = withProgressEllipsis(title);
  const fittedTitle = decorated
    ? fitLine(decorated, Math.max(8, width - spinner.length - 'Thinking'.length - 3))
    : '';
  return line(
    span(spinner, { color: 'green' }),
    span('Thinking', { color: 'green', bold: true }),
    ...(fittedTitle ? [span(` · ${fittedTitle}`, { color: 'ansi256(248)' })] : []),
  );
}

function thinkingNoteLine(note: string, width: number): TuiLine {
  return line(
    span('│  ', { color: 'green' }),
    span(fitLine(note, Math.max(8, width - 3)), { color: 'ansi256(248)' }),
  );
}




function buildRecoveryStatusLines(status: string, width: number): TuiLine[] {
  const [label = '', ...rest] = status.split(' · ');
  const detail = rest.join(' · ');
  const labelSpan = span(fitLine(label, Math.max(1, width - 2)), { color: 'yellow', bold: true });
  if (!detail) return [line(span('● ', { color: 'yellow' }), labelSpan)];
  if (displayWidth(`● ${label} · ${detail}`) <= width) {
    return [line(span('● ', { color: 'yellow' }), labelSpan, span(` · ${detail}`))];
  }
  return [
    line(span('● ', { color: 'yellow' }), labelSpan),
    ...wrapText(detail, Math.max(1, width - 2)).map((row) => plainLine(`  ${row}`)),
  ];
}

function buildLiveLines(
  state: ShellState,
  width: number,
  spinnerFrame: number,
  elapsedSeconds: number,
  nowMs: number,
): TuiLine[] {
  if (!state.busy) return [];
  if (state.approvalPrompt || state.sudoPrompt || state.userInputPrompt) {
    return [
      plainLine(''),
      plainLine(buildWorkingClockLine(state, elapsedSeconds), { color: 'yellow' }),
    ];
  }
  const lines: TuiLine[] = [plainLine('')];
  if (state.activeTurnInput) {
    lines.push(...renderTranscriptEntryLines(
      {
        body: state.activeTurnInput,
        kind: 'user',
        preformatted: state.activeTurnInputPreformatted,
        title: 'You',
      },
      width,
    ));
    lines.push(plainLine(''));
  }



  const toolEntries = state.workingTools.slice(-WORKING_TOOL_PREVIEW_ROWS);
  if (toolEntries.length > 0) {
    for (const entry of toolEntries) {
      const color = getEntryColor(entry.kind);
      const body = entry.body.split('\n')[0]?.trim();
      lines.push(
        line(
          span('● ', { color }),
          span(entry.title, { color, bold: true }),
          ...(body ? [span(` ${truncate(body, 140)}`, { color })] : []),
        ),
      );
    }
    lines.push(plainLine(''));
  }
  const logLines = state.commandLog.slice(-COMMAND_PREVIEW_LINES);
  if (logLines.length > 0) {
    lines.push(plainLine('⋮ output', { color: 'gray', dim: true }));
    for (const outputLine of logLines) {
      lines.push(plainLine(outputLine, { color: 'gray', dim: true }));
    }
    lines.push(plainLine(''));
  }
  lines.push(plainLine(buildWorkingClockLine(state, elapsedSeconds), { color: 'yellow' }));
  if (state.recoveryStatus) {
    lines.push(...buildRecoveryStatusLines(state.recoveryStatus, width));
  }
  if (state.usageNotice) {
    lines.push(plainLine(''));
    lines.push(...renderTranscriptEntryLines(state.usageNotice, width));
  }



  const turnMessages = state.turnMessages ?? [];
  if (turnMessages.length > 0) {
    lines.push(plainLine(''));
    lines.push(
      ...buildTurnMessageLines(turnMessages, width, todoProgressTick(nowMs)),
    );
  }
  const todos = state.todos ?? [];
  if (todos.length > 0) {
    lines.push(plainLine(''));
    lines.push(
      ...renderTodoListLines(todos, width, {
        header: true,
        progressTick: todoProgressTick(nowMs),
      }),
    );
  }
  const visibleTitle = state.thinkingTitle.trim();
  const visibleNotes = state.thinkingNotes.filter(Boolean);






  if (visibleTitle || visibleNotes.length > 0) {
    lines.push(plainLine(''));
    if (todos.length > 0) {


      const minimalText =
        visibleTitle && visibleTitle !== 'Thinking'
          ? visibleTitle
          : (visibleNotes[visibleNotes.length - 1] ?? '');
      lines.push(
        thinkingHeaderLine(
          spinnerFrame,
          minimalText || THINKING_FALLBACK_PHRASES[0],
          width,
        ),
      );
    } else {



      const headerTitle =
        visibleTitle && visibleTitle !== 'Thinking' ? visibleTitle : '';
      lines.push(
        thinkingHeaderLine(
          spinnerFrame,
          headerTitle || THINKING_FALLBACK_PHRASES[0],
          width,
        ),
      );
      for (const note of visibleNotes.slice(0, THINKING_NOTE_PREVIEW_ROWS)) {
        lines.push(thinkingNoteLine(note, width));
      }
    }
  }
  return lines;
}

function lineCharCount(row: TuiLine): number {


  return row.spans.reduce((total, item) => total + displayWidth(item.text), 0);
}

function overlayPanelLine(row: TuiLine, width: number, color: string): TuiLine {
  const padding = Math.max(0, width - lineCharCount(row));
  return line(
    span('│ ', { color }),
    ...row.spans,
    span(' '.repeat(padding)),
    span(' │', { color }),
  );
}

function overlayPanelMarginLineCount(height: number): number {
  return height < OVERLAY_PANEL_MARGIN_MIN_ROWS
    ? 0
    : OVERLAY_PANEL_MARGIN_LINES;
}

function overlayPanelContentBudget(height: number): number {
  if (!Number.isFinite(height)) {
    return Number.POSITIVE_INFINITY;
  }
  const margins = overlayPanelMarginLineCount(height) * 2;
  return Math.max(1, Math.floor(height) - margins - 2);
}

function buildOverlayPanel(
  rows: TuiLine[],
  width: number,
  color: string,
  height = Number.POSITIVE_INFINITY,
  maxWidth = OVERLAY_PANEL_MAX_WIDTH,
): TuiLine[] {
  const panelWidth = Math.max(24, Math.min(width, maxWidth));
  const innerWidth = Math.max(1, panelWidth - 4);



  const margin = Array.from(
    {
      length: overlayPanelMarginLineCount(height),
    },
    () => plainLine(''),
  );
  return [
    ...margin,
    plainLine(`╭${'─'.repeat(panelWidth - 2)}╮`, { color }),
    ...rows.map((row) => overlayPanelLine(row, innerWidth, color)),
    plainLine(`╰${'─'.repeat(panelWidth - 2)}╯`, { color }),
    ...margin,
  ];
}

interface ModelPickerOptionRow {
  costRating: number;
  current: boolean;
  disabled: boolean;
  group: 'auto' | 'models';
  id: number;
  label: string;
  note: string;
  publicId: number;
}

function padSpansToInnerWidth(spans: TuiSpan[], innerWidth: number): TuiSpan[] {
  const used = spans.reduce((total, part) => total + displayWidth(part.text), 0);
  const pad = Math.max(0, innerWidth - used);
  if (pad === 0) return spans;
  return [...spans, span(' '.repeat(pad))];
}

function modelPickerPanelSideLine(
  content: TuiLine,
  innerWidth: number,
): TuiLine {
  return overlayPanelLine(content, innerWidth, MODEL_PICKER_BORDER_COLOR);
}

const MODEL_PICKER_COST_WIDTH = 6;
const MODEL_PICKER_MODEL_MIN_WIDTH = 42;
const MODEL_PICKER_MODEL_MAX_WIDTH = 54;
const MODEL_PICKER_COLUMN_GAP = '   ';
const MODEL_PICKER_WIDE_MIN_WIDTH = 78;

function modelPickerTopBorder(panelWidth: number): TuiLine {
  return pickerTopBorder(panelWidth, ' TheGitAI - Model Selection ', ' Model Selection ');
}

function pickerTopBorder(panelWidth: number, fullTitle: string, compactTitle: string): TuiLine {
  const title = panelWidth >= fullTitle.length + 4 ? fullTitle : compactTitle;
  const available = Math.max(0, panelWidth - 2 - [...title].length);
  const left = Math.floor(available / 2);
  const right = available - left;
  return line(
    span(`╭${'─'.repeat(left)}`, { color: MODEL_PICKER_BORDER_COLOR }),
    span(title, { color: MODEL_PICKER_ACCENT_COLOR, bold: true }),
    span(`${'─'.repeat(right)}╮`, { color: MODEL_PICKER_BORDER_COLOR }),
  );
}

function modelPickerDivider(panelWidth: number, scrollLabel = ''): TuiLine {
  const label = scrollLabel ? ` ${fitLine(scrollLabel, panelWidth - 4)} ` : '';
  return plainLine(`├${label}${'─'.repeat(Math.max(0, panelWidth - 2 - displayWidth(label)))}┤`, {
    color: MODEL_PICKER_BORDER_COLOR,
  });
}

function modelPickerCell(
  text: string,
  width: number,
  style: Partial<Omit<TuiSpan, 'text'>> = {},
): TuiSpan {
  const fitted = fitLine(text, width);
  return span(`${fitted}${' '.repeat(Math.max(0, width - [...fitted].length))}`, style);
}

function modelPickerCostText(rating: number): string {
  const steps = Math.max(1, Math.min(3, Math.round(rating)));
  return '$'.repeat(steps);
}

function modelPickerModelWidth(innerWidth: number): number {
  return Math.min(MODEL_PICKER_MODEL_MAX_WIDTH, Math.max(
    MODEL_PICKER_MODEL_MIN_WIDTH,
    innerWidth - MODEL_PICKER_COST_WIDTH - MODEL_PICKER_COLUMN_GAP.length * 2 - 18,
  ));
}

function modelPickerNotesWidth(innerWidth: number): number {
  return Math.max(
    18,
    innerWidth -
      modelPickerModelWidth(innerWidth) -
      MODEL_PICKER_COST_WIDTH -
      MODEL_PICKER_COLUMN_GAP.length * 2,
  );
}

function modelPickerModelSpans(
  option: ModelPickerOptionRow,
  selected: boolean,
  effort: ReasoningEffort,
  width: number,
  showCurrentTag: boolean,
  labelStyle: Partial<Omit<TuiSpan, 'text'>>,
): TuiSpan[] {
  const tag = option.current && showCurrentTag ? ' (current)' : '';
  const effortText = option.group === 'auto' || effort === 'default'
    ? ''
    : ` · ${REASONING_EFFORT_LABELS[effort]}`;
  const nameWidth = Math.max(1, width - displayWidth(tag + effortText) - 2);
  const label = `${selected ? '▶ ' : '  '}${fitModelLabel(option.label, nameWidth)}`;
  const used = displayWidth(label + effortText + tag);
  const locked = option.disabled ? { color: MODEL_PICKER_LOCKED_COLOR } : null;
  return [
    span(label, labelStyle),
    span(effortText, locked ?? { color: mutedColor(), bold: selected }),
    span(tag, locked ?? { color: 'gray' }),
    span(' '.repeat(Math.max(0, width - used))),
  ];
}

function modelPickerItemLines(
  option: ModelPickerOptionRow,
  selected: boolean,
  effort: ReasoningEffort,
  innerWidth: number,
): TuiLine[] {
  const lockedStyle = option.disabled ? { color: MODEL_PICKER_LOCKED_COLOR } : undefined;
  const labelStyle = lockedStyle ?? (selected ? { color: 'cyan', bold: true } : {});
  const cost = modelPickerCostText(option.costRating);

  if (innerWidth < MODEL_PICKER_WIDE_MIN_WIDTH) {
    const costWidth = 3;
    const modelWidth = Math.max(12, innerWidth - costWidth - 2);
    const row = [
      ...modelPickerModelSpans(
        option,
        selected,
        effort,
        modelWidth,
        false,
        labelStyle,
      ),
      span('  '),
      modelPickerCell(cost, costWidth, lockedStyle),
    ];
    return [
      modelPickerPanelSideLine(
        line(...padSpansToInnerWidth(row, innerWidth)),
        innerWidth,
      ),
    ];
  }

  const row = [
    ...modelPickerModelSpans(
      option,
      selected,
      effort,
      modelPickerModelWidth(innerWidth),
      true,
      labelStyle,
    ),
    span(MODEL_PICKER_COLUMN_GAP),
    modelPickerCell(cost, MODEL_PICKER_COST_WIDTH, lockedStyle),
    span(MODEL_PICKER_COLUMN_GAP),
    modelPickerCell(option.note, modelPickerNotesWidth(innerWidth), lockedStyle ?? { color: 'gray' }),
  ];
  return [
    modelPickerPanelSideLine(
      line(...padSpansToInnerWidth(row, innerWidth)),
      innerWidth,
    ),
  ];
}

function modelPickerHeadingLine(title: string, innerWidth: number, withColumns: boolean): TuiLine {
  const heading = { color: MODEL_PICKER_ACCENT_COLOR, bold: true };
  if (!withColumns || innerWidth < MODEL_PICKER_WIDE_MIN_WIDTH) {
    return line(modelPickerCell(title, Math.max(1, innerWidth), heading));
  }
  const muted = { color: 'gray' };
  return line(
    modelPickerCell(title, modelPickerModelWidth(innerWidth), heading),
    span(MODEL_PICKER_COLUMN_GAP),
    modelPickerCell('Cost', MODEL_PICKER_COST_WIDTH, muted),
    span(MODEL_PICKER_COLUMN_GAP),
    modelPickerCell('Notes', modelPickerNotesWidth(innerWidth), muted),
  );
}

type ModelPickerDisplayRow =
  | { kind: 'heading'; title: string; withColumns: boolean }
  | { kind: 'gap' }
  | { kind: 'paused'; text: string }
  | { kind: 'option'; index: number };

function modelPickerDisplayRows(
  options: ModelPickerOptionRow[],
  pausedCount: number,
  innerWidth: number,
): ModelPickerDisplayRow[] {
  const rows: ModelPickerDisplayRow[] = [];
  const autoIndexes = options.flatMap((option, index) => (option.group === 'auto' ? [index] : []));
  const modelIndexes = options.flatMap((option, index) => (option.group === 'models' ? [index] : []));
  if (autoIndexes.length) {
    rows.push({ kind: 'heading', title: 'Auto', withColumns: true });
    rows.push(...autoIndexes.map((index) => ({ kind: 'option' as const, index })));
  }
  if (modelIndexes.length || pausedCount > 0) {
    if (rows.length) rows.push({ kind: 'gap' });
    rows.push({ kind: 'heading', title: 'Models', withColumns: rows.length === 0 });
    rows.push(...modelIndexes.map((index) => ({ kind: 'option' as const, index })));
    if (pausedCount > 0) {
      const lines = wrapText(PAUSED_MODELS_NOTE, Math.max(1, innerWidth - 2));
      rows.push(...lines.map((text) => ({ kind: 'paused' as const, text })));
    }
  }
  return rows;
}

function modelPickerLayout(
  options: ModelPickerOptionRow[],
  selectedIndex: number,
  innerWidth: number,
  availableHeight: number,
  pausedCount: number,
) {
  const rows = modelPickerDisplayRows(options, pausedCount, innerWidth);
  const showEffortDetails = rows.length + 8 <= availableHeight;
  const fixedLineCount = showEffortDetails ? 8 : 5;
  const selectedRow = Math.max(0, rows.findIndex((row) => row.kind === 'option' && row.index === selectedIndex));
  const window = modelPickerWindow(rows.length, selectedRow, availableHeight - fixedLineCount);
  const visibleRows = rows.slice(window.start, window.end);
  return {
    showEffortDetails,
    fixedLineCount,
    visibleRows,
    above: rows.slice(0, window.start).filter((row) => row.kind === 'option').length,
    below: rows.slice(window.end).filter((row) => row.kind === 'option').length,
  };
}

export function modelPickerPageSize(state: ShellState, cols: number, rows: number): number {
  const options = buildModelPickerOptions(state.currentModelId, state.serverModels);
  const panelWidth = Math.max(28, Math.min(frameContentWidth(cols), MODEL_PICKER_PANEL_MAX_WIDTH));
  const layout = modelPickerLayout(options, state.modelPickerIndex, panelWidth - 4, rows, pausedModelCount(state.serverModels));
  return Math.max(1, layout.visibleRows.filter((row) => row.kind === 'option').length);
}

function buildModelPickerPanel(
  options: ModelPickerOptionRow[],
  selectedIndex: number,
  width: number,
  availableHeight: number,
  efforts: ProjectModelEfforts = {},
  pausedCount = 0,
): TuiLine[] {
  const panelWidth = Math.max(28, Math.min(width, MODEL_PICKER_PANEL_MAX_WIDTH));
  const innerWidth = Math.max(1, panelWidth - 4);
  const { showEffortDetails, fixedLineCount, visibleRows, above, below } = modelPickerLayout(
    options, selectedIndex, innerWidth, availableHeight, pausedCount,
  );
  const scrolling = above > 0 || below > 0;
  const bodyLineCount = visibleRows.length + fixedLineCount;
  const marginLineCount = Math.max(
    0,
    Math.min(
      MODEL_PICKER_PANEL_MARGIN_LINES,
      Math.floor((availableHeight - bodyLineCount) / 2),
    ),
  );
  const margin = Array.from(
    { length: marginLineCount },
    () => plainLine(''),
  );
  const body: TuiLine[] = [modelPickerTopBorder(panelWidth)];
  for (const row of visibleRows) {
    if (row.kind === 'heading') {
      body.push(modelPickerPanelSideLine(modelPickerHeadingLine(row.title, innerWidth, row.withColumns), innerWidth));
    } else if (row.kind === 'gap') {
      body.push(modelPickerPanelSideLine(plainLine(''), innerWidth));
    } else if (row.kind === 'paused') {
      body.push(modelPickerPanelSideLine(plainLine(fitLine(`  ${row.text}`, innerWidth), { color: 'gray' }), innerWidth));
    } else {
      const option = options[row.index]!;
      body.push(...modelPickerItemLines(option, row.index === selectedIndex, projectModelEffort(efforts, option.publicId), innerWidth));
    }
  }
  const selected = options[selectedIndex];
  const lockedSelection = selected?.disabled ? selected : undefined;
  const lockedLines = lockedSelection ? wrapText(lockedSelection.note, innerWidth) : [];
  const selectedEffort = projectModelEffort(efforts, selected?.publicId ?? 0);
  const autoSelected = selected?.group === 'auto';
  const effortChoices = REASONING_EFFORTS.map((effort) =>
    effort === selectedEffort ? `[${REASONING_EFFORT_LABELS[effort]}]` : REASONING_EFFORT_LABELS[effort],
  ).join('  ');
  const fullEffort = autoSelected ? 'Reasoning effort: Auto Adjusted' : `Reasoning effort: ${effortChoices}`;
  const effortText = [...fullEffort].length <= innerWidth
    ? fullEffort
    : autoSelected
      ? 'Effort: Auto Adjusted'
      : `Effort: ${REASONING_EFFORT_LABELS[selectedEffort]}  ←/→`;
  const effortDescription = autoSelected
    ? 'Auto picks the model and its reasoning effort for each session.'
    : REASONING_EFFORT_DESCRIPTIONS[selectedEffort];
  const fullHint = autoSelected
    ? '↑/↓ model  •  Enter select  •  Esc cancel'
    : '↑/↓ model  •  ←/→ effort  •  Enter select/save  •  Esc cancel';
  const compactHint = autoSelected ? '↑↓ · Enter · Esc' : '↑↓ · ←→ · Enter · Esc';
  const navigationHint = scrolling
    ? fullHint.replace('↑/↓ model', '↑/↓ scroll  •  PgUp/PgDn page  •  Home/End')
    : fullHint;
  const compactNavigationHint = scrolling
    ? innerWidth >= 39 ? '↑↓ PgUp/PgDn Home/End · ←→ · Enter · Esc' : '↑↓ PgUp/PgDn Enter Esc'
    : compactHint;
  const hint = [...navigationHint].length <= innerWidth ? navigationHint : compactNavigationHint;
  body.push(
    modelPickerDivider(panelWidth, scrolling ? modelPickerScrollLabel(above, below, innerWidth) : ''),
    lockedSelection
      ? modelPickerPanelSideLine(plainLine(fitLine(showEffortDetails ? (lockedLines[0] ?? '') : lockedSelection.note, innerWidth), { color: 'yellow', bold: true }), innerWidth)
      : modelPickerPanelSideLine(plainLine(fitLine(effortText, innerWidth), { color: 'cyan', bold: true }), innerWidth),
    ...(showEffortDetails ? [
      modelPickerPanelSideLine(plainLine(''), innerWidth),
      lockedSelection
        ? modelPickerPanelSideLine(plainLine(fitLine(lockedLines.slice(1).join(' '), innerWidth), { color: 'yellow', bold: true }), innerWidth)
        : modelPickerPanelSideLine(plainLine(fitLine(effortDescription, innerWidth), { color: 'gray' }), innerWidth),
      modelPickerPanelSideLine(plainLine(''), innerWidth),
    ] : []),
    modelPickerPanelSideLine(
      plainLine(fitLine(hint, innerWidth), { color: 'gray' }),
      innerWidth,
    ),
    plainLine(`╰${'─'.repeat(panelWidth - 2)}╯`, { color: MODEL_PICKER_BORDER_COLOR }),
  );
  return [...margin, ...body, ...margin];
}

const SKILLS_PICKER_PANEL_MAX_WIDTH = 96;
const SKILLS_PICKER_DESCRIPTION_LINES = 3;

function skillsPickerDetailLines(item: SkillsPickerItem, innerWidth: number): TuiLine[] {
  const wrapped = wrapText(item.description, innerWidth);
  const description = wrapped.length > SKILLS_PICKER_DESCRIPTION_LINES
    ? [
        ...wrapped.slice(0, SKILLS_PICKER_DESCRIPTION_LINES - 1),
        fitLine(wrapped.slice(SKILLS_PICKER_DESCRIPTION_LINES - 1).join(' '), innerWidth),
      ]
    : wrapped;
  const descriptionStyle = item.group === 'not-loaded' ? { color: 'yellow', bold: true } : {};
  return [
    ...description.map((text) => plainLine(text, descriptionStyle)),
    ...(item.path ? [plainLine(fitLine(item.path, innerWidth), { color: 'gray' })] : []),
    ...(item.notes.length ? [plainLine(fitLine(item.notes.join('; '), innerWidth), { color: 'gray' })] : []),
  ];
}

export function buildSkillsPickerPanel(
  items: SkillsPickerItem[],
  selectedIndex: number,
  width: number,
  availableHeight: number,
): TuiLine[] {
  const panelWidth = Math.max(28, Math.min(width, SKILLS_PICKER_PANEL_MAX_WIDTH));
  const innerWidth = Math.max(1, panelWidth - 4);
  const side = (row: TuiLine) => modelPickerPanelSideLine(row, innerWidth);
  const rows: Array<{ kind: 'heading'; title: string } | { kind: 'item'; index: number }> = [];
  items.forEach((item, index) => {
    if (items[index - 1]?.group !== item.group) {
      rows.push({ kind: 'heading', title: SKILLS_PICKER_GROUP_TITLES[item.group] });
    }
    rows.push({ kind: 'item', index });
  });
  const detailHeight = Math.max(0, ...items.map((item) => skillsPickerDetailLines(item, innerWidth).length));
  const selected = items[selectedIndex];
  const detail = selected ? skillsPickerDetailLines(selected, innerWidth) : [];
  const addHint = wrapText(SKILLS_PICKER_ADD_HINT, innerWidth);
  const fullHint = '↑/↓ move  •  Enter use  •  Esc close';
  const hint = [...fullHint].length <= innerWidth ? fullHint : '↑↓ · Enter · Esc';
  const fixedLineCount = 4 + detailHeight + addHint.length + 1;
  const visibleCount = Math.min(rows.length, Math.max(1, availableHeight - fixedLineCount));
  const selectedRow = Math.max(0, rows.findIndex((row) => row.kind === 'item' && row.index === selectedIndex));
  const firstVisible = Math.max(0, Math.min(selectedRow - visibleCount + 1, rows.length - visibleCount));
  const body: TuiLine[] = [pickerTopBorder(panelWidth, ' TheGitAI - Skills ', ' Skills ')];
  for (const row of rows.slice(firstVisible, firstVisible + visibleCount)) {
    if (row.kind === 'heading') {
      body.push(side(modelPickerHeadingLine(row.title, innerWidth, false)));
      continue;
    }
    const item = items[row.index]!;
    const isSelected = row.index === selectedIndex;
    const style = !item.usable
      ? { color: MODEL_PICKER_LOCKED_COLOR }
      : isSelected
        ? { color: 'cyan', bold: true }
        : {};
    body.push(side(plainLine(fitLine(`${isSelected ? '▶ ' : '  '}/${item.name}`, innerWidth), style)));
  }
  body.push(
    modelPickerDivider(panelWidth),
    ...detail.map(side),
    ...Array.from({ length: detailHeight - detail.length }, () => side(plainLine(''))),
    side(plainLine('')),
    ...addHint.map((text) => side(plainLine(text, { color: 'gray' }))),
    side(plainLine(fitLine(hint, innerWidth), { color: 'gray' })),
    plainLine(`╰${'─'.repeat(panelWidth - 2)}╯`, { color: MODEL_PICKER_BORDER_COLOR }),
  );
  const marginLineCount = Math.max(
    0,
    Math.min(MODEL_PICKER_PANEL_MARGIN_LINES, Math.floor((availableHeight - body.length) / 2)),
  );
  const margin = Array.from({ length: marginLineCount }, () => plainLine(''));
  return [...margin, ...body, ...margin];
}

const SHORTCUTS_PANEL_MAX_WIDTH = 96;
const SHORTCUTS_KEY_COLUMN_MIN = 10;

function shortcutsTopBorder(panelWidth: number): TuiLine {
  return pickerTopBorder(panelWidth, ' TheGitAI - Keyboard & mouse ', ' Shortcuts ');
}







export function buildShortcutsPanel(
  groups: ShortcutGroup[],
  width: number,
  availableHeight: number,
): TuiLine[] {
  const panelWidth = Math.max(28, Math.min(width, SHORTCUTS_PANEL_MAX_WIDTH));
  const innerWidth = Math.max(1, panelWidth - 4);
  const keyWidth = Math.max(
    SHORTCUTS_KEY_COLUMN_MIN,
    ...groups.flatMap((group) => group.rows.map((row) => displayWidth(row.keys))),
  );
  const side = (row: TuiLine) =>
    overlayPanelLine(row, innerWidth, MODEL_PICKER_BORDER_COLOR);
  const groupLines = (group: ShortcutGroup, spaced: boolean): TuiLine[] => [
    ...(spaced ? [side(plainLine(''))] : []),
    side(
      plainLine(fitLine(group.title, innerWidth), {
        color: MODEL_PICKER_ACCENT_COLOR,
        bold: true,
      }),
    ),
    ...group.rows.map((row) =>
      side(
        line(
          span(
            `  ${row.keys}${' '.repeat(Math.max(0, keyWidth - displayWidth(row.keys)))}  `,
            { bold: true },
          ),
          span(
            fitLine(row.description, Math.max(1, innerWidth - keyWidth - 4)),
            { color: 'gray' },
          ),
        ),
      ),
    ),
  ];

  const chromeRows = 4;
  const budget = Math.max(1, availableHeight - chromeRows);
  const spacedBody = groups.flatMap((group, index) => groupLines(group, index > 0));
  const plainBody = groups.flatMap((group) => groupLines(group, false));
  let body = spacedBody;
  let hidden = 0;
  if (spacedBody.length > budget) {



    body = plainBody;
    if (plainBody.length > budget) {
      body = [];
      hidden = groups.reduce((total, group) => total + group.rows.length, 0);
      for (const group of groups) {
        const whole = groupLines(group, false);
        if (body.length + whole.length <= budget) {
          body = [...body, ...whole];
          hidden -= group.rows.length;
          continue;
        }

        const room = budget - body.length - 1;
        if (room >= 1) {
          const kept = group.rows.slice(0, room);
          body = [...body, ...groupLines({ ...group, rows: kept }, false)];
          hidden -= kept.length;
        }
        break;
      }
    }
  }
  const hint =
    hidden > 0 ? `esc close  •  ${hidden} more in /help` : 'esc close';
  return [
    shortcutsTopBorder(panelWidth),
    ...body,
    plainLine(`├${'─'.repeat(panelWidth - 2)}┤`, {
      color: MODEL_PICKER_BORDER_COLOR,
    }),
    side(plainLine(fitLine(hint, innerWidth), { color: 'gray' })),
    plainLine(`╰${'─'.repeat(panelWidth - 2)}╯`, {
      color: MODEL_PICKER_BORDER_COLOR,
    }),
  ];
}

function commandPaletteTopBorder(panelWidth: number): TuiLine {
  const prefix = '╭─ Commands ';
  const suffix = '╮';
  const dashCount = Math.max(0, panelWidth - prefix.length - suffix.length);
  return line(
    span('╭─ ', { color: MODEL_PICKER_BORDER_COLOR }),
    span('Commands', { color: MODEL_PICKER_ACCENT_COLOR, bold: true }),
    span(` ${'─'.repeat(dashCount)}╮`, { color: MODEL_PICKER_BORDER_COLOR }),
  );
}

function commandPaletteSeparatorLine(innerWidth: number): TuiLine {
  return modelPickerPanelSideLine(
    line(span('┈'.repeat(Math.max(1, innerWidth)), { color: 'gray', dim: true })),
    innerWidth,
  );
}

function commandPaletteItemLines(
  option: SlashCommandOption,
  selected: boolean,
  innerWidth: number,
): TuiLine[] {
  if (selected) {
    const titleSpans = padSpansToInnerWidth(
      [
        span('▌', {
          color: MODEL_PICKER_ACCENT_COLOR,
          bold: true,
        }),
        span('▶ ', {
          color: MODEL_PICKER_ACCENT_COLOR,
          bold: true,
        }),
        span(option.command, {
          color: MODEL_PICKER_ACCENT_COLOR,
          bold: true,
        }),
      ],
      innerWidth,
    );
    const metaSpans = padSpansToInnerWidth(
      [
        span(fitLine(`${MODEL_PICKER_META_INDENT}${option.description}`, innerWidth), {
          color: 'gray',
        }),
      ],
      innerWidth,
    );
    return [
      modelPickerPanelSideLine(line(...titleSpans), innerWidth),
      modelPickerPanelSideLine(line(...metaSpans), innerWidth),
    ];
  }
  return [
    modelPickerPanelSideLine(
      line(
        span('  ', { color: 'gray' }),
        span(option.command, { color: MODEL_PICKER_ACCENT_COLOR }),
      ),
      innerWidth,
    ),
    modelPickerPanelSideLine(
      line(span(fitLine(`${MODEL_PICKER_META_INDENT}${option.description}`, innerWidth), { color: 'gray' })),
      innerWidth,
    ),
  ];
}

function buildCommandPalettePanel(
  suggestions: SlashCommandOption[],
  selectedIndex: number,
  hiddenCount: number,
  width: number,
): TuiLine[] {
  const panelWidth = Math.max(28, Math.min(width, MODEL_PICKER_PANEL_MAX_WIDTH));
  const innerWidth = Math.max(1, panelWidth - 4);
  const margin = Array.from(
    { length: MODEL_PICKER_PANEL_MARGIN_LINES },
    () => plainLine(''),
  );
  const body: TuiLine[] = [
    plainLine('TheGitAI - Commands', {
      color: MODEL_PICKER_ACCENT_COLOR,
      bold: true,
    }),
    plainLine(''),
    commandPaletteTopBorder(panelWidth),
    modelPickerPanelSideLine(plainLine(''), innerWidth),
  ];
  suggestions.forEach((suggestion, index) => {
    body.push(
      ...commandPaletteItemLines(suggestion, index === selectedIndex, innerWidth),
    );
    if (index < suggestions.length - 1) {
      body.push(commandPaletteSeparatorLine(innerWidth));
    }
  });



  if (hiddenCount > 0) {
    body.push(
      commandPaletteSeparatorLine(innerWidth),
      modelPickerPanelSideLine(
        plainLine(`  ${hiddenCount} more  •  keep typing to narrow`, {
          color: 'gray',
          dim: true,
        }),
        innerWidth,
      ),
    );
  }
  body.push(
    modelPickerPanelSideLine(plainLine(''), innerWidth),
    modelPickerPanelSideLine(
      line(span('─'.repeat(innerWidth), { color: MODEL_PICKER_BORDER_COLOR })),
      innerWidth,
    ),
    modelPickerPanelSideLine(
      plainLine('↑/↓ choose  •  Tab or Enter accept  •  Esc cancel', { color: 'gray' }),
      innerWidth,
    ),
    plainLine(`╰${'─'.repeat(panelWidth - 2)}╯`, { color: MODEL_PICKER_BORDER_COLOR }),
  );
  return [...margin, ...body, ...margin];
}

export function formatElapsedClock(elapsedSeconds: number): string {
  if (elapsedSeconds < 60) return `${elapsedSeconds}s`;
  return `${Math.floor(elapsedSeconds / 60)}m ${String(elapsedSeconds % 60).padStart(2, '0')}s`;
}



export function buildWorkingClockLine(
  state: Pick<ShellState, 'analyzingImages' | 'busyPausedAt'> & {
    generatingImage?: boolean;
  },
  elapsedSeconds: number,
): string {
  const elapsed = formatElapsedClock(elapsedSeconds);



  if (state.busyPausedAt != null) {
    return `${WORKING_CLOCK_ICON} Paused · ${elapsed} · waiting for your response`;
  }
  const label =
    state.generatingImage
      ? 'Generating image'
      : state.analyzingImages > 0
        ? state.analyzingImages > 1
          ? 'Analyzing images'
          : 'Analyzing image'
        : 'Working';
  return `${WORKING_CLOCK_ICON} ${label} · ${elapsed}`;
}




export function approvalPanelInnerWidth(width: number): number {
  return Math.max(1, Math.max(24, Math.min(width, OVERLAY_PANEL_MAX_WIDTH)) - 4);
}

export function userInputPanelInnerWidth(width: number): number {
  return Math.max(
    1,
    Math.max(24, Math.min(width, USER_INPUT_PANEL_MAX_WIDTH)) - 4,
  );
}

export function approvalPaddingEnabled(height: number): boolean {
  return height >= APPROVAL_PADDING_MIN_ROWS;
}


export function approvalPreviewBudget(height: number): number {
  const chrome =
    APPROVAL_OVERLAY_CHROME_ROWS +
    (approvalPaddingEnabled(height) ? APPROVAL_PADDING_CHROME_ROWS : 0);
  return Math.max(
    APPROVAL_PREVIEW_MIN_ROWS,
    Math.min(APPROVAL_PREVIEW_MAX_ROWS, Math.floor(height / 2) - chrome),
  );
}




export function approvalPreviewRows(
  prompt: NonNullable<ShellState['approvalPrompt']>,
  innerWidth: number,
): TuiLine[] {
  const previewWidth = Math.max(8, innerWidth - APPROVAL_SCROLLBAR_COLUMNS);
  if (prompt.diffPreview) {
    return renderDiffPreviewLines(
      prompt.diffPreview,
      previewWidth,
      prompt.diffPreview.lines.length,
      { summary: true },
    );
  }
  const reasonRows = prompt.reason
    ? [...wrapText(prompt.reason, previewWidth).map((text) => plainLine(text, { bold: true })), plainLine('')]
    : [];
  return [
    ...reasonRows,
    ...wrapText(prompt.body, previewWidth).map((text) =>
      plainLine(text, { color: OVERLAY_BORDER_COLOR }),
    ),
  ];
}

export function approvalScrollLimit(
  prompt: ShellState['approvalPrompt'],
  width: number,
  height: number,
): number {
  if (!prompt) return 0;
  return Math.max(
    0,
    approvalPreviewRows(prompt, approvalPanelInnerWidth(width)).length -
      approvalPreviewBudget(height),
  );
}




function approvalScrollbarGlyphs(
  totalRows: number,
  visibleRows: number,
  offset: number,
): string[] {
  const thumbRows = Math.max(
    1,
    Math.min(visibleRows, Math.round((visibleRows * visibleRows) / totalRows)),
  );
  const maxOffset = totalRows - visibleRows;
  const thumbTop =
    maxOffset <= 0
      ? 0
      : Math.round((offset / maxOffset) * (visibleRows - thumbRows));
  return Array.from({ length: visibleRows }, (_, index) =>
    index >= thumbTop && index < thumbTop + thumbRows
      ? APPROVAL_SCROLLBAR_THUMB
      : APPROVAL_SCROLLBAR_TRACK,
  );
}

function withScrollbarGlyph(target: TuiLine, glyph: string, column: number): TuiLine {
  const padding = Math.max(1, column - lineCharCount(target));
  return {
    spans: [
      ...target.spans,
      span(' '.repeat(padding)),
      span(glyph, {
        color: 'gray',
        dim: glyph === APPROVAL_SCROLLBAR_TRACK,
      }),
    ],
  };
}

export interface ApprovalPreviewWindow {

  firstVisibleRow: number;
  lastVisibleRow: number;
  lines: TuiLine[];

  offset: number;
  totalRows: number;
}

export function buildApprovalPreviewWindow(
  prompt: NonNullable<ShellState['approvalPrompt']>,
  innerWidth: number,
  height: number,
  requestedOffset: number,
): ApprovalPreviewWindow {
  const rows = approvalPreviewRows(prompt, innerWidth);
  const budget = approvalPreviewBudget(height);
  if (rows.length <= budget) {
    return {
      firstVisibleRow: rows.length === 0 ? 0 : 1,
      lastVisibleRow: rows.length,
      lines: rows,
      offset: 0,
      totalRows: rows.length,
    };
  }
  const offset = Math.max(0, Math.min(requestedOffset, rows.length - budget));
  const visible = rows.slice(offset, offset + budget);
  const glyphs = approvalScrollbarGlyphs(rows.length, budget, offset);
  return {
    firstVisibleRow: offset + 1,
    lastVisibleRow: offset + visible.length,
    lines: visible.map((target, index) =>
      withScrollbarGlyph(target, glyphs[index]!, innerWidth - 1),
    ),
    offset,
    totalRows: rows.length,
  };
}

export function approvalScrollStatusLine(window: ApprovalPreviewWindow): string {
  return `lines ${window.firstVisibleRow}–${window.lastVisibleRow} of ${window.totalRows} · PgUp/PgDn scrolls`;
}



export function rightAlignedLine(
  text: string,
  width: number,
  style: Parameters<typeof plainLine>[1] = {},
): TuiLine {
  return plainLine(`${' '.repeat(Math.max(0, width - displayWidth(text)))}${text}`, style);
}

function buildOverlayLines(
  state: ShellState,
  width: number,
  height: number,
  nowMs: number,
): TuiLine[] {
  const lines: TuiLine[] = [];
  const panelWidth = Math.max(24, Math.min(width, OVERLAY_PANEL_MAX_WIDTH));
  const innerWidth = approvalPanelInnerWidth(width);
  if (state.sudoPrompt) {
    const prompt = state.sudoPrompt;
    const passwordWidth = Math.max(0, innerWidth - 11);
    lines.push(
      plainLine('Sudo Authentication Required', {
        color: OVERLAY_BORDER_COLOR,
        bold: true,
      }),
    );
    lines.push(
      ...wrapText(
        'Agents can make mistakes. This command may change your system. Proceed at your own risk.',
        innerWidth,
      ).map((text) => plainLine(text, { color: OVERLAY_WARNING_COLOR })),
    );
    lines.push(plainLine(''));
    const commandLines = wrapText(prompt.command, Math.max(1, innerWidth - 9));
    commandLines.forEach((text, index) => {
      lines.push(
        index === 0
          ? line(
              span('Command: ', {
                color: OVERLAY_BORDER_COLOR,
                bold: true,
              }),
              span(text, { color: OVERLAY_BORDER_COLOR }),
            )
          : line(
              span('         '),
              span(text, { color: OVERLAY_BORDER_COLOR }),
            ),
      );
    });
    lines.push(plainLine(''));






    lines.push(
      ...wrapText(SUDO_PASSWORD_ASSURANCE, innerWidth).map((text) =>
        plainLine(text, { color: SUDO_ASSURANCE_COLOR }),
      ),
    );
    lines.push(plainLine(''));
    lines.push(
      line(
        span('Password: ', { color: 'cyan', bold: true }),
        span('•'.repeat(Math.min(prompt.passwordLength, passwordWidth)), {
          color: 'cyan',
        }),
        span(' ', { inverse: true }),
      ),
    );
    lines.push(
      plainLine('Press Enter to submit, Escape to cancel', { color: 'gray' }),
    );
    return buildOverlayPanel(lines, width, OVERLAY_BORDER_COLOR, height);
  }
  if (state.userInputPrompt) {
    if (height < 3) {
      return [];
    }
    return buildOverlayPanel(
      buildUserInputOverlayLines(
        state.userInputPrompt,
        userInputPanelInnerWidth(width),
        overlayPanelContentBudget(height),
      ),
      width,
      USER_INPUT_BORDER_COLOR,
      height,
      USER_INPUT_PANEL_MAX_WIDTH,
    );
  }
  if (state.approvalPrompt) {
    const prompt = state.approvalPrompt;
    const padded = approvalPaddingEnabled(height);
    lines.push(plainLine(prompt.title, {
      color: APPROVAL_ACCENT_COLOR,
      bold: true,
    }));
    if (padded) lines.push(plainLine(''));
    if (prompt.diffPreview && prompt.filePath) {
      lines.push(
        line(
          span('● ', { color: 'green' }),
          span('Update(', { bold: true }),
          span(prompt.filePath, { color: 'cyan', bold: true }),
          span(')', { bold: true }),
        ),
      );
    }



    const previewWindow = buildApprovalPreviewWindow(
      prompt,
      innerWidth,
      height,
      state.approvalScrollOffset ?? 0,
    );
    lines.push(...previewWindow.lines);



    if (padded) lines.push(plainLine(''));
    if (previewWindow.totalRows > previewWindow.lines.length) {
      lines.push(
        rightAlignedLine(approvalScrollStatusLine(previewWindow), innerWidth, {
          color: APPROVAL_SCROLL_STATUS_COLOR,
        }),
      );
      if (padded) lines.push(plainLine(''));
    }








    const options = prompt.options ?? [];
    const noteRoom = Math.max(1, Math.min(3, height - lines.length - options.length - (padded ? 1 : 0) - 3));
    options.forEach((option, index) => {
      const selected = index === state.approvalCursor;
      lines.push(
        line(
          span(selected ? '› ' : '  ', {
            color: selected ? APPROVAL_ACCENT_COLOR : 'gray',
          }),
          span(option.label, {
            color: selected ? APPROVAL_ACCENT_COLOR : undefined,
            bold: selected,
          }),
        ),
      );
      if (!selected || option.decision?.kind !== 'deny') return;
      const note = String(state.approvalNote ?? '');
      if (!note) {
        lines.push(plainLine('    Type to tell TheGitAI what to do instead (optional)', { color: 'gray' }));
        return;
      }
      const rows = wrapText(`${note}▏`, Math.max(1, innerWidth - 5));
      const shown = rows.slice(-noteRoom);
      shown.forEach((text, row) => {
        lines.push(plainLine(`    ${row === 0 && rows.length > shown.length ? '…' : ''}${text}`));
      });
    });
    if (padded) lines.push(plainLine(''));
    lines.push(
      plainLine('↑/↓ moves • Enter confirms • Esc denies', {
        color: 'gray',
      }),
    );
    return buildOverlayPanel(lines, width, OVERLAY_BORDER_COLOR, height);
  }
  if (state.shortcutsOpen) {
    lines.push(...buildShortcutsPanel(buildShortcutGroups(process.platform, state.shortcuts), width, height));
  }
  if (state.skillsPickerOpen) {
    lines.push(
      ...buildSkillsPickerPanel(state.skillsPickerItems ?? [], state.skillsPickerIndex ?? 0, width, height),
    );
  }
  if (state.modelPickerOpen) {
    const options = buildModelPickerOptions(state.currentModelId, state.serverModels);
    lines.push(
      ...buildModelPickerPanel(
        options,
        state.modelPickerIndex,
        width,
        height,
        state.modelPickerEfforts,
        pausedModelCount(state.serverModels),
      ),
    );
  }
  if (state.jobsPickerOpen) {
    lines.push(...buildJobsPickerLines(state, width, height, nowMs));
  }
  if (state.resumePickerOpen) {
    const filtered = filterResumeSessions(
      state.resumePickerSessions,
      state.resumePickerFilter,
      state.serverModels,
    );
    const pickerWidth = Math.max(20, width - 2);
    const divider = () =>
      plainLine('─'.repeat(pickerWidth), { color: 'gray', dim: true });
    lines.push(
      plainLine('Resume a previous session', { color: 'cyan', bold: true }),
    );
    lines.push(
      line(
        span('Search: ', { color: 'gray' }),
        span(state.resumePickerFilter, {}),
        span('█', { color: 'gray' }),
      ),
    );
    lines.push(divider());



    const maxCards = Math.max(
      2,
      Math.min(filtered.length, Math.floor((height - 10) / 3)),
    );
    let start = 0;
    if (filtered.length > maxCards) {
      start = Math.min(
        Math.max(0, state.resumePickerIndex - Math.floor(maxCards / 2)),
        filtered.length - maxCards,
      );
    }
    const visible = filtered.slice(start, start + maxCards);
    if (start > 0) {
      lines.push(
        plainLine(`  … ${start} newer`, { color: 'gray', dim: true }),
      );
    }
    for (const [offset, session] of visible.entries()) {
      const index = start + offset;
      const selected = index === state.resumePickerIndex;
      const prompt =
        singleLinePreview(session.lastUserMessage, pickerWidth) ||
        session.name ||
        `Session ${session.id}`;
      lines.push(
        line(
          span(selected ? '› ' : '  ', { color: 'cyan' }),
          span(
            fitLine(prompt, Math.max(10, pickerWidth - 2)),
            selected
              ? { color: 'cyan', bold: true }
              : session.lastUserMessage
                ? {}
                : { color: 'gray', dim: true },
          ),
        ),
      );
      const meta = [
        formatRelativeTime(session.updatedAt),
        pickerModelLabel(session.modelId, state.serverModels),
        session.branch ?? null,
      ]
        .filter(Boolean)
        .join(' · ');
      lines.push(
        line(
          span('    '),
          span(fitLine(meta, Math.max(10, pickerWidth - 4)), {
            color: selected ? 'cyan' : 'gray',
            dim: !selected,
          }),
        ),
      );
      if (offset < visible.length - 1) lines.push(plainLine(''));
    }
    const remaining = filtered.length - (start + visible.length);
    if (remaining > 0) {
      lines.push(
        plainLine(`  … ${remaining} older`, { color: 'gray', dim: true }),
      );
    }
    if (filtered.length === 0) {
      lines.push(plainLine('No sessions match.', { color: 'gray' }));
    }
    lines.push(divider());
    lines.push(
      plainLine('↑/↓ move · enter resume · esc start new · ctrl+c quit', {
        color: 'gray',
      }),
    );
  }
  const suggestions = getSlashCommandSuggestions(state.input);
  if (
    !state.busy &&
    !state.exiting &&
    !state.modelPickerOpen &&
    !state.skillsPickerOpen &&
    !state.resumePickerOpen &&
    state.input.trimStart().startsWith('/') &&
    !state.input.includes(' ') &&
    suggestions.length > 0
  ) {
    lines.push(
      ...buildCommandPalettePanel(
        suggestions,
        state.commandCursor,
        getHiddenSlashCommandCount(state.input),
        width,
      ),
    );
  }
  return lines;
}

function countSectionLines(sections: TuiSection[]): number {
  return sections.reduce((sum, section) => sum + section.lines.length, 0);
}

function countDrawnRows(sections: TuiSection[], width: number): number {
  return sections.reduce(
    (sum, section) =>
      sum +
      (section.kind === 'composer'
        ? section.lines.reduce(
            (rows, item) => rows + wrapText(item.spans.map((part) => part.text).join(''), width).length,
            0,
          )
        : section.lines.length),
    0,
  );
}

function livePanelPinned(state: ShellState): boolean {
  return Boolean(
    state.approvalPrompt ||
      state.sudoPrompt ||
      state.userInputPrompt ||
      state.jobsPickerOpen ||
      state.shortcutsOpen ||
      state.modelPickerOpen ||
      state.skillsPickerOpen ||
      state.resumePickerOpen,
  );
}

export function transcriptLiveRowCount(
  state: ShellState,
  cols: number,
  spinnerFrame: number,
  elapsedSeconds: number,
  nowMs = 0,
): number {
  if (livePanelPinned(state)) return 0;
  return buildLiveLines(
    state,
    Math.max(1, frameContentWidth(cols) - 2),
    spinnerFrame,
    elapsedSeconds,
    nowMs,
  ).length;
}

export function userInputViewportForFrame(
  state: ShellState,
  cols: number,
  rows: number,
  spinnerFrame: number,
  elapsedSeconds: number,
  nowMs = 0,
): UserInputViewport {
  const contentWidth = frameContentWidth(cols);
  const liveRows = livePanelPinned(state)
    ? buildLiveLines(state, contentWidth, spinnerFrame, elapsedSeconds, nowMs).length
    : 0;
  const overlayHeight = Math.max(
    0,
    rows - liveRows - composerFooterLines(state, contentWidth).length,
  );
  return {
    width: userInputPanelInnerWidth(contentWidth),
    maxRows: overlayPanelContentBudget(overlayHeight),
  };
}













function sliceTranscriptLines(
  lines: TuiLine[],
  maxLines: number,
  scrollOffset: number,
): TuiLine[] {
  if (maxLines <= 0 || lines.length <= maxLines) {
    return lines;
  }
  const maxOffset = Math.max(0, lines.length - maxLines);
  const offset = Math.min(Math.max(scrollOffset, 0), maxOffset);
  const start = Math.max(0, lines.length - maxLines - offset);
  return lines.slice(start, start + maxLines);
}

const BACK_TO_BOTTOM_LABEL = '↓ Back to Bottom (Ctrl + End)';

function backToBottomLines(width: number): TuiLine[] {
  const label = fitLine(BACK_TO_BOTTOM_LABEL, width);
  const pad = Math.max(0, Math.floor((width - displayWidth(label)) / 2));
  return [
    line(span(' '.repeat(pad)), span(label, { color: 'cyan', bold: true })),
    plainLine(''),
  ];
}

export function buildTuiFrame(
  state: ShellState,
  cols: number,
  rows: number,
  spinnerFrame: number,
  elapsedSeconds: number,
  nowMs = 0,
  openMs = Infinity,
): TuiFrame {
  const contentWidth = frameContentWidth(cols);
  const gutter = Math.max(Math.floor((cols - contentWidth) / 2), 0);
  const buildTranscriptLines = (wrapWidth: number): TuiLine[] => {
    const blocks = state.transcript.map((entry) =>
      cachedTranscriptEntryLines(entry, wrapWidth),
    );
    const lines: TuiLine[] = [];
    blocks.forEach((block, index) => {
      if (index > 0) {
        lines.push(plainLine(''));
      }
      lines.push(...block);
    });
    if (!livePanelPinned(state)) {
      lines.push(...buildLiveLines(state, wrapWidth, spinnerFrame, elapsedSeconds, nowMs));
    }
    return lines;
  };
  let transcriptLines = buildTranscriptLines(contentWidth);
  const sections: TuiSection[] = [];
  if (livePanelPinned(state)) {
    const liveLines = buildLiveLines(
      state,
      contentWidth,
      spinnerFrame,
      elapsedSeconds,
      nowMs,
    );
    const answering = Boolean(
      state.approvalPrompt || state.sudoPrompt || state.userInputPrompt,
    );
    if (liveLines.length > 0) {
      sections.push({
        kind: 'live',
        lines: answering ? liveLines : [...liveLines, plainLine('')],
      });
    }
  }
  const overlayActive = Boolean(
    state.approvalPrompt || state.sudoPrompt || state.userInputPrompt,
  );








  if (
    !state.resumePickerOpen &&
    !state.modelPickerOpen &&
    !state.jobsPickerOpen &&
    !state.shortcutsOpen &&
    !state.skillsPickerOpen &&
    !overlayActive
  ) {
    const composerLines: TuiLine[] = [];



    if (state.busy && state.status === 'Starting a new conversation...') {
      composerLines.push(
        line(span('Starting a new conversation…', { color: 'gray', dim: true })),
      );
    } else if (state.queuedMessage) {




      const imageCount = state.queuedMessage.imageAttachments.length;
      composerLines.push(
        line(
          span('Queued', { color: 'cyan', bold: true }),
          span('  Enter', { color: 'cyan', bold: true }),
          span(
            imageCount > 0
              ? ' sends it with the next prompt'
              : ' sends it to the agent now',
            { color: 'gray' },
          ),
          span('  ·  ↑', { color: 'cyan', bold: true }),
          span(' edit', { color: 'gray' }),
          span('  ·  Esc', { color: 'cyan', bold: true }),
          span(' discard', { color: 'gray' }),
        ),
      );
    } else {
      const promptLabel = composerPromptLabel(state);
      const basePlaceholder = state.busy
        ? 'Type to queue the next message'
        : 'Type a request or /help';
      const placeholder = state.voice
        ? ''
        : state.voiceEnabled && state.voiceHint
          ? `${basePlaceholder}  ·  ${voiceHint({ shortcuts: state.shortcuts ?? {}, voiceMode: state.voiceMode ?? 'hold' })}`
          : basePlaceholder;
      const interim = state.voice?.interim.trim() ?? '';
      const shown = interim
        ? joinDictatedText(state.input, state.cursor, interim)
        : { input: state.input, cursor: state.cursor };
      composerLines.push(
        ...buildComposerInputLines(
          shown.input,
          shown.cursor,
          promptLabel,
          placeholder,
          contentWidth,
          {
            ...(interim ? { dim: [shown.cursor - interim.length, shown.cursor] as [number, number] } : {}),
            cursorSpan: voiceCursor(state),
          },
        ),
      );
    }
    sections.push({
      kind: 'composer',
      lines: [...composerLines, plainLine(''), ...composerFooterLines(state, contentWidth)],
      ...(voiceTitle(state) ? { title: voiceTitle(state)! } : {}),
    });
  }
  if (state.userInputPrompt) {
    sections.push({
      kind: 'busyFooter',
      lines: composerFooterLines(state, contentWidth),
    });
  }











  const overlayHeight = state.userInputPrompt
    ? Math.max(0, rows - countSectionLines(sections))
    : state.jobsPickerOpen || state.shortcutsOpen || state.modelPickerOpen || state.skillsPickerOpen
      ? Math.max(
          Math.min(rows, JOBS_PICKER_MIN_ROWS),
          rows - countSectionLines(sections),
        )
      : rows;
  const overlayLines = buildOverlayLines(
    state,
    contentWidth,
    overlayHeight,
    nowMs,
  );
  if (overlayLines.length > 0) {
    sections.push({ kind: 'overlay', lines: overlayLines });
  }

  const reservedLines = countDrawnRows(
    sections.filter((section) => section.kind !== 'transcript'),
    contentWidth,
  );



  const composerGap = sections.some((section) => section.kind === 'composer') ? 1 : 0;
  let transcriptBudget = Math.max(1, rows - reservedLines - composerGap - 1);
  const look = holidaySceneShown(state, nowMs);
  const freeRows = transcriptBudget - transcriptLines.length - 1;
  if (look && freeRows > 0 && overlayLines.length === 0) {
    transcriptLines = [
      ...transcriptLines,
      plainLine(''),
      ...holidaySceneLines(look, new Date(nowMs), contentWidth, freeRows, openMs),
    ];
  }
  let transcriptScrollLimit = Math.max(0, transcriptLines.length - transcriptBudget);




  if (transcriptScrollLimit > 0 && contentWidth > 2) {
    transcriptLines = buildTranscriptLines(contentWidth - 2);
    transcriptScrollLimit = Math.max(0, transcriptLines.length - transcriptBudget);
  }
  let transcriptScrollOffset = Math.min(
    Math.max(state.transcriptScrollOffset, 0),
    transcriptScrollLimit,
  );
  if (transcriptScrollOffset > 0 && transcriptBudget > 1) {
    transcriptBudget -= 1;
    transcriptScrollLimit += 1;
    transcriptScrollOffset = Math.min(state.transcriptScrollOffset, transcriptScrollLimit);
    const pill = backToBottomLines(contentWidth > 2 ? contentWidth - 2 : contentWidth);
    const liveIndex = sections.findIndex((section) => section.kind === 'live');
    if (liveIndex >= 0) {
      sections[liveIndex] = { ...sections[liveIndex]!, lines: [...pill, ...sections[liveIndex]!.lines] };
    } else {
      sections.unshift({ kind: 'live', lines: pill });
    }
  }
  sections.unshift({
    kind: 'transcript',
    lines: sliceTranscriptLines(transcriptLines, transcriptBudget, transcriptScrollOffset),
  });

  return {
    cols,
    rows,
    gutter,
    contentWidth,
    spinnerFrame,
    transcriptScrollLimit,
    transcriptScrollOffset,
    sections,
  };
}

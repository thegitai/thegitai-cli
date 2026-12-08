import type { ToolCall } from '../types.js';

export type StepKind =
  | 'read'
  | 'list'
  | 'search'
  | 'script'
  | 'webSearch'
  | 'webPage'
  | 'browser'
  | 'computer'
  | 'check'
  | 'image'
  | 'skill'
  | 'memory'
  | 'tool';

export interface StepCommand {
  text: string;
  failed: boolean;
}

export interface TurnSteps {
  counts: Partial<Record<StepKind, number>>;
  order: StepKind[];
  commands: StepCommand[];
  single: string;
  total: number;
}

export interface TurnStepFields {
  steps: string | undefined;
  commands: StepCommand[] | undefined;
  moreCommands: number | undefined;
}

export const EMPTY_TURN_STEPS: TurnSteps = Object.freeze({
  counts: Object.freeze({}),
  order: Object.freeze([]) as unknown as StepKind[],
  commands: Object.freeze([]) as unknown as StepCommand[],
  single: '',
  total: 0,
});

export const LISTED_COMMANDS = 3;

const SINGLE_STEP_MAX_CHARS = 96;
const COMMAND_MAX_CHARS = 200;

const STEP_KINDS: Record<string, StepKind> = {
  read_file: 'read',
  read_document: 'read',
  read_image_file: 'read',
  list_files: 'list',
  list_directories: 'list',
  grep_code: 'search',
  search_code: 'search',
  run_node_script: 'script',
  thegitai_web_search: 'webSearch',
  thegitai_web_fetch: 'webPage',
  get_diagnostics: 'check',
  generate_image: 'image',
  use_skill: 'skill',
  recall: 'memory',
};

const UNCOUNTED_TOOLS = new Set([
  'patch_file',
  'str_replace',
  'write_file',
  'delete_file',
  'undo_edit',
  'replace_document_text',
  'update_todos',
  'remember',
  'request_user_input',
  'shell_job_output',
  'shell_job_kill',
]);

export function stepKindForTool(name: string): StepKind | null {
  if (UNCOUNTED_TOOLS.has(name) || name === 'run_command') return null;
  const known = STEP_KINDS[name];
  if (known) return known;
  if (name === 'browser' || name.startsWith('browser_')) return 'browser';
  if (name.startsWith('computer_')) return 'computer';
  return 'tool';
}

function clip(text: string, max = SINGLE_STEP_MAX_CHARS): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max - 1).trimEnd()}…` : flat;
}

function stepTarget(call: ToolCall, result: any): string {
  return String(
    call.args?.filePath ?? call.args?.file_path ?? result?.filePath ?? '',
  ).trim();
}

function describeSingleStep(kind: StepKind, call: ToolCall, result: any): string {
  const target = stepTarget(call, result);
  switch (kind) {
    case 'read':
      return target ? clip(`Read ${target}`) : '';
    case 'list': {
      const pattern = String(call.args?.pattern ?? '').trim();
      return pattern ? clip(`Listed ${pattern}`) : 'Listed files';
    }
    case 'search': {
      const pattern = String(call.args?.query ?? call.args?.pattern ?? '').trim();
      return pattern ? clip(`Searched "${pattern}"`) : '';
    }
    case 'webSearch': {
      const query = String(call.args?.query ?? '').trim();
      return query ? clip(`Searched the web for "${query}"`) : '';
    }
    case 'webPage': {
      const url = String(call.args?.url ?? '').trim();
      return url ? clip(`Read ${url}`) : '';
    }
    default:
      return '';
  }
}

function stepRan(kind: StepKind, result: any): boolean {
  if (result?.skipped === true) return false;
  if (kind === 'script') return true;
  return result?.ok === true;
}

function commandStep(call: ToolCall, result: any): StepCommand | null {
  if (result?.skipped === true) return null;
  const text = String(call.args?.command ?? result?.command ?? '')
    .split('\n')
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' ↵ ');
  if (!text) return null;
  return { text: clip(text, COMMAND_MAX_CHARS), failed: result?.ok !== true };
}

export function countStep(
  steps: TurnSteps,
  call: ToolCall,
  result: unknown,
): TurnSteps {
  const name = String(call?.name ?? '');
  if (name === 'run_command') {
    const command = commandStep(call, result);
    if (!command) return steps;
    return { ...steps, commands: [...steps.commands, command], total: steps.total + 1 };
  }
  const kind = stepKindForTool(name);
  if (!kind || !stepRan(kind, result)) return steps;
  const seen = steps.counts[kind] ?? 0;
  return {
    ...steps,
    counts: { ...steps.counts, [kind]: seen + 1 },
    order: seen > 0 ? steps.order : [...steps.order, kind],
    single: steps.order.length === 0 ? describeSingleStep(kind, call, result) : '',
    total: steps.total + 1,
  };
}

function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

function stepPhrase(kind: StepKind, count: number): string {
  switch (kind) {
    case 'read':
      return `read ${count} ${plural(count, 'file', 'files')}`;
    case 'list':
      return count === 1 ? 'listed files' : `listed files ${count} times`;
    case 'search':
      return `searched ${count} ${plural(count, 'pattern', 'patterns')}`;
    case 'script':
      return `ran ${count} ${plural(count, 'script', 'scripts')}`;
    case 'webSearch':
      return count === 1 ? 'searched the web' : `searched the web ${count} times`;
    case 'webPage':
      return `read ${count} web ${plural(count, 'page', 'pages')}`;
    case 'browser':
      return `${count} browser ${plural(count, 'step', 'steps')}`;
    case 'computer':
      return `${count} computer ${plural(count, 'step', 'steps')}`;
    case 'check':
      return `ran ${count} ${plural(count, 'check', 'checks')}`;
    case 'image':
      return `generated ${count} ${plural(count, 'image', 'images')}`;
    case 'skill':
      return `loaded ${count} ${plural(count, 'skill', 'skills')}`;
    case 'memory':
      return count === 1 ? 'searched memory' : `searched memory ${count} times`;
    case 'tool':
      return `used ${count} ${plural(count, 'tool', 'tools')}`;
  }
}

export function formatTurnSteps(steps: TurnSteps): string {
  if (steps.order.length === 0) return '';
  const counted = steps.order.reduce((sum, kind) => sum + (steps.counts[kind] ?? 0), 0);
  if (counted === 1 && steps.single) return steps.single;
  const text = steps.order
    .map((kind) => stepPhrase(kind, steps.counts[kind] ?? 0))
    .join(' · ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function turnStepFields(steps: TurnSteps): TurnStepFields {
  const listed = steps.commands.slice(0, LISTED_COMMANDS);
  const more = steps.commands.length - listed.length;
  return {
    steps: formatTurnSteps(steps) || undefined,
    commands: listed.length ? listed : undefined,
    moreCommands: more > 0 ? more : undefined,
  };
}

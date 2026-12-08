import { isReasoningEffort, REASONING_EFFORTS, type ReasoningEffort } from './reasoning-effort.js';

export const AUTH_COMMANDS = new Set(['login', 'whoami', 'logout']);
const VALUE_OPTIONS = new Set(['--session', '--resume', '--print', '-p', '--model', '--effort']);
const SWITCH_OPTIONS = new Map<string, 'autoYes' | 'listSessions' | 'help' | 'version' | 'usage'>([
  ['--yes', 'autoYes'],
  ['-y', 'autoYes'],
  ['--list-sessions', 'listSessions'],
  ['--help', 'help'],
  ['-h', 'help'],
  ['--version', 'version'],
  ['-v', 'version'],
  ['--usage', 'usage'],
]);

export interface ParsedArgs {
  command: string | null;
  autoYes: boolean;
  help: boolean;
  version: boolean;
  usage: boolean;
  session: string | null;
  listSessions: boolean;
  unknownOption: string | null;
  argumentError: string | null;
  prompt: string;
  printPrompt: string | null;
  model: string | null;
  effort: ReasoningEffort | null;
}

function nextOptionValue(option: string, nextArg: string | undefined): string | undefined {
  if (nextArg === undefined) return undefined;
  if (option === '-p' || option === '--print') {
    const name = nextArg.split('=', 1)[0]!;
    if (SWITCH_OPTIONS.has(nextArg) || VALUE_OPTIONS.has(name)) return undefined;
    return nextArg;
  }
  return nextArg.startsWith('-') ? undefined : nextArg;
}

function hasPromptWordsAfter(args: string[]): boolean {
  for (let i = 1; i < args.length; i++) {
    const arg = args[i]!;
    if (VALUE_OPTIONS.has(arg) && nextOptionValue(arg, args[i + 1]) !== undefined) {
      i += 1;
      continue;
    }
    if (!arg.startsWith('-')) return true;
  }
  return false;
}

export function parseArgs(argv: string[]): ParsedArgs {
  const args = argv.slice(2);
  const firstArg = args[0];
  const command =
    firstArg && AUTH_COMMANDS.has(firstArg) &&
    (firstArg !== 'login' || !hasPromptWordsAfter(args))
      ? firstArg
      : null;
  const parsed: ParsedArgs = {
    command,
    autoYes: false,
    help: false,
    version: false,
    usage: false,
    session: null,
    listSessions: false,
    unknownOption: null,
    argumentError: null,
    prompt: '',
    printPrompt: null,
    model: null,
    effort: null,
  };
  const promptParts: string[] = [];

  for (let i = command ? 1 : 0; i < args.length; i++) {
    const arg = args[i]!;
    const equals = arg.indexOf('=');
    const option = equals === -1 ? arg : arg.slice(0, equals);
    if (VALUE_OPTIONS.has(option)) {
      const value = equals === -1
        ? nextOptionValue(option, args[i + 1])
        : arg.slice(equals + 1);
      if (equals === -1 && value !== undefined) i += 1;
      if (!value?.trim()) {
        parsed.argumentError ??= `Expected a value for ${option}.`;
        continue;
      }
      switch (option) {
        case '--session':
        case '--resume':
          parsed.session = value;
          break;
        case '--print':
        case '-p':
          if (parsed.printPrompt !== null) {
            parsed.argumentError ??= 'Use --print with a single quoted request.';
          }
          parsed.printPrompt = value.trim();
          break;
        case '--model':
          parsed.model = value.trim();
          break;
        case '--effort': {
          const effort = value.trim().toLowerCase();
          if (isReasoningEffort(effort)) parsed.effort = effort;
          else parsed.argumentError ??= `Invalid --effort. Choose ${REASONING_EFFORTS.join(', ')}.`;
          break;
        }
      }
      continue;
    }

    const flag = SWITCH_OPTIONS.get(arg);
    if (flag) parsed[flag] = true;
    else if (arg.startsWith('-')) parsed.unknownOption ??= arg;
    else promptParts.push(arg);
  }

  parsed.prompt = promptParts.join(' ').trim();
  const inspectionCommand = parsed.usage || parsed.listSessions || (command && command !== 'login');
  if (parsed.printPrompt !== null && (command || inspectionCommand || parsed.session || parsed.prompt)) {
    parsed.argumentError ??= 'Use --print with a single quoted request and no other command or session.';
  } else if ((parsed.model || parsed.effort) && inspectionCommand) {
    parsed.argumentError ??= '--model and --effort require a coding session.';
  }
  return parsed;
}

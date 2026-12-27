import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { redactToolOutput } from './secret-preview.js';

const CAPTURE_HALF = 512 * 1024;
const SHELL_PREVIEW = 4000;
const SEARCH_PREVIEW = 8000;

export function createCommandCapture() {
  let head = '';
  let tail = '';
  let length = 0;
  return {
    append(chunk: string) {
      length += chunk.length;
      const remaining = CAPTURE_HALF - head.length;
      head += chunk.slice(0, remaining);
      tail += chunk.slice(remaining);
      if (tail.length > 2 * CAPTURE_HALF) tail = tail.slice(-CAPTURE_HALF);
    },
    recent() {
      return (head.slice(-1000) + tail.slice(-1000)).slice(-1000);
    },
    truncated() {
      return length > 2 * CAPTURE_HALF;
    },
    text() {
      const end = tail.slice(-CAPTURE_HALF);
      const omitted = length - head.length - end.length;
      return omitted
        ? `${head}\n... (${omitted} characters omitted at capture limit) ...\n${end}`
        : head + end;
    },
  };
}

function saveOutput(
  tool: 'run_command' | 'run_node_script' | 'grep_code',
  text: string,
  scratchDir: () => string,
) {
  try {
    const outputFile = path.join(scratchDir(), `${tool}-${randomUUID()}.txt`);
    writeFileSync(outputFile, text, { flag: 'wx', mode: 0o600 });
    return { outputFile };
  } catch {
    return { outputFileError: 'Could not save the truncated output in session scratch.' };
  }
}

export function boundCommandOutput(output: string): string {
  if (output.length <= SHELL_PREVIEW) return output;
  const headSize = Math.floor(SHELL_PREVIEW * 0.2);
  const tailSize = SHELL_PREVIEW - headSize;
  return (
    output.slice(0, headSize) +
    `\n\n... (${output.length - SHELL_PREVIEW} chars truncated) ...\n\n` +
    output.slice(-tailSize)
  );
}

export function commandOutput(
  raw: string,
  scratchDir: () => string,
  tool: 'run_command' | 'run_node_script' = 'run_command',
) {
  const text = redactToolOutput(raw);
  if (text.length <= SHELL_PREVIEW) return { output: text };
  return {
    output: boundCommandOutput(text),
    ...saveOutput(tool, text, scratchDir),
  };
}

export function searchOutput(raw: string, limit: number, scratchDir: () => string) {
  const lines = raw.split('\n').filter(Boolean).slice(0, limit);
  const matchCount = lines.length;
  const matches = redactToolOutput(lines.join('\n'));
  if (matches.length <= SEARCH_PREVIEW) return { matchCount, matches };
  return {
    matchCount,
    matches: `${matches.slice(0, SEARCH_PREVIEW)}\n... (truncated)`,
    ...saveOutput('grep_code', matches, scratchDir),
  };
}

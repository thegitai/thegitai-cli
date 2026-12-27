interface HunkLine {
  kind: 'context' | 'remove' | 'add';
  text: string;
  noNewline?: boolean;
}

interface Hunk {
  numbers: { oldStart: number; newStart: number } | null;
  lines: HunkLine[];
  tail: number;
}

interface FileLine {
  text: string;
  eol: string | null;
}

interface LocatedHunk {
  index: number;
  lines: HunkLine[];
  at: number;
  oldCount: number;
  start: number;
  end: number;
}

export interface PlacedHunk {
  oldStart: number;
  oldCount: number;
  newStart: number;
  newCount: number;
}

export interface PatchResult {
  content: string;
  hunks: (PlacedHunk | null)[];
}

const NUMBERED_HEADER = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/;
const ENVELOPE_END = /^\*\*\* End (?:Patch|of File)/;
const MAX_LISTED_MATCHES = 5;

function parseHunkBody(body: string[]): Pick<Hunk, 'lines' | 'tail'> {
  let end = body.length;
  while (end > 0 && body[end - 1] === '') end--;
  const lines: HunkLine[] = [];
  for (const line of body.slice(0, end)) {
    if (line === '' || line.startsWith(' ')) {
      lines.push({ kind: 'context', text: line.slice(1) });
    } else if (line.startsWith('-')) {
      lines.push({ kind: 'remove', text: line.slice(1) });
    } else if (line.startsWith('+')) {
      lines.push({ kind: 'add', text: line.slice(1) });
    } else if (line.startsWith('\\ No newline')) {
      const marked = lines.at(-1);
      if (marked) marked.noNewline = true;
    } else if (!ENVELOPE_END.test(line)) {
      throw new Error(
        `Patch line ${JSON.stringify(line)} has no prefix. ` +
          'Start every line in a hunk with a space (unchanged), + (added) or - (removed).',
      );
    }
  }
  let tail = 0;
  while (isBlankContext(lines[lines.length - 1 - tail])) tail++;
  return { lines, tail };
}

function isBlankContext(line: HunkLine | undefined): boolean {
  return line?.kind === 'context' && line.text === '';
}

function parseHunks(patchText: string): Hunk[] {
  const hunks: { header: string; body: string[] }[] = [];
  for (const line of patchText.split(/\r?\n/)) {
    if (line.startsWith('@@')) hunks.push({ header: line, body: [] });
    else hunks.at(-1)?.body.push(line);
  }
  return hunks.map(({ header, body }) => {
    const match = header.match(NUMBERED_HEADER);
    return {
      numbers: match
        ? { oldStart: Number(match[1]), newStart: Number(match[2]) }
        : null,
      ...parseHunkBody(body),
    };
  });
}

function splitFileLines(content: string): FileLine[] {
  const parts = content.split('\n');
  const tail = parts.pop() ?? '';
  const lines: FileLine[] = parts.map((part) =>
    part.endsWith('\r')
      ? { text: part.slice(0, -1), eol: '\r\n' }
      : { text: part, eol: '\n' },
  );
  if (tail !== '') lines.push({ text: tail, eol: '' });
  return lines;
}

function joinFileLines(
  lines: FileLine[],
  newline: string,
  endsWithNewline: boolean,
): string {
  return lines
    .map(({ text, eol }, index) => {
      if (index < lines.length - 1) return `${text}${eol || newline}`;
      return `${text}${eol ?? (endsWithNewline ? newline : '')}`;
    })
    .join('');
}

function matchingLines(
  file: FileLine[],
  old: HunkLine[],
  tail: number,
  at: number,
): number {
  let count = 0;
  while (count < old.length) {
    const line = file[at + count];
    const matches = line
      ? line.text === old[count]!.text
      : count >= old.length - tail;
    if (!matches) break;
    count++;
  }
  return count;
}

function formatActualFileSnippet(file: FileLine[], lineIndex: number): string {
  const before = Math.max(0, lineIndex - 3);
  const after = Math.min(file.length, lineIndex + 4);
  const width = String(after).length;
  const rows: string[] = [];
  for (let i = before; i < after; i++) {
    const marker = i === lineIndex ? '→' : ' ';
    rows.push(`${marker} ${String(i + 1).padStart(width)}: ${file[i]!.text}`);
  }
  return rows.join('\n');
}

function mismatchError(
  file: FileLine[],
  old: HunkLine[],
  tail: number,
  expected: number | null,
): Error {
  let best = expected ?? 0;
  let matched = matchingLines(file, old, 0, best);
  for (let at = 0; at < file.length; at++) {
    const count = matchingLines(file, old, tail, at);
    const nearer =
      expected !== null && Math.abs(at - expected) < Math.abs(best - expected);
    if (count > matched || (count > 0 && count === matched && nearer)) {
      best = at;
      matched = count;
    }
  }
  const wanted = old[matched]!;
  if (matched === 0 && expected === null) {
    return new Error(
      `Patch hunk not found: no line in the file matches ${JSON.stringify(wanted.text)}. ` +
        'Re-read the file to get the current lines and rebuild the hunk before retrying.',
    );
  }
  const lineIndex = best + matched;
  const actual = file[lineIndex];
  const label = wanted.kind === 'remove' ? 'removal' : 'context';
  return new Error(
    `Patch ${label} mismatch at line ${lineIndex + 1}:\n` +
      `  Expected: ${JSON.stringify(wanted.text)}\n` +
      `  Got:      ${actual ? JSON.stringify(actual.text) : 'end of file'}\n\n` +
      `Actual file around line ${lineIndex + 1}:\n${formatActualFileSnippet(file, lineIndex)}\n\n` +
      'Re-read the file to get the current lines and rebuild the hunk before retrying.',
  );
}

function findOldLines(
  file: FileLine[],
  old: HunkLine[],
  tail: number,
  expected: number | null,
): number {
  const fits = (at: number) =>
    matchingLines(file, old, tail, at) === old.length;
  if (expected !== null && expected <= file.length && fits(expected)) {
    return expected;
  }
  const matches: number[] = [];
  for (let at = 0; at < file.length; at++) if (fits(at)) matches.push(at);
  if (matches.length === 1) return matches[0]!;
  if (matches.length === 0) throw mismatchError(file, old, tail, expected);
  const listed = matches
    .slice(0, MAX_LISTED_MATCHES)
    .map((at) => at + 1)
    .join(', ');
  throw new Error(
    `Patch hunk matches ${matches.length} places in the file (starting at line ${listed}${matches.length > MAX_LISTED_MATCHES ? ', ...' : ''}). ` +
      'Add more unchanged lines around the change so it matches only one place, or start the hunk header at the exact line.',
  );
}

function findInsertion(
  file: FileLine[],
  numbers: Hunk['numbers'],
  delta: number,
): number {
  if (!numbers) {
    if (file.length === 0) return 0;
    throw new Error(
      'Patch hunk only adds lines and has no line number, so there is no way to tell where they go. ' +
        'Add the unchanged lines around the insertion.',
    );
  }
  const { oldStart, newStart } = numbers;
  const gap = newStart - oldStart;
  const after = gap === 1 || gap === delta + 1;
  const before = !after && (gap === 0 || gap === delta);
  const at = before ? Math.max(0, oldStart - 1) : oldStart;
  if (at > file.length) {
    throw new Error(
      `Patch hunk claims insertion at line ${oldStart} but the file only has ${file.length} line(s). ` +
        'Re-read the file to get current line numbers before patching.',
    );
  }
  return at;
}

function locateHunks(file: FileLine[], hunks: Hunk[]): LocatedHunk[] {
  const located: LocatedHunk[] = [];
  let delta = 0;
  for (const [index, { numbers, lines, tail }] of hunks.entries()) {
    const first = lines.findIndex((line) => line.kind !== 'context');
    if (first < 0) continue;
    const last = lines.findLastIndex((line) => line.kind !== 'context');
    const old = lines.filter((line) => line.kind !== 'add');
    const at = old.length
      ? findOldLines(
          file,
          old,
          tail,
          numbers && Math.max(0, numbers.oldStart - 1),
        )
      : findInsertion(file, numbers, delta);
    const changed = lines.slice(first, last + 1);
    const start = at + first;
    located.push({
      index,
      lines: changed,
      at,
      oldCount: Math.min(old.length, file.length - at),
      start,
      end: start + changed.filter((line) => line.kind !== 'add').length,
    });
    delta += lines.length - old.length;
    delta -= lines.filter((line) => line.kind === 'remove').length;
  }
  return located.sort((a, b) => a.start - b.start || a.end - b.end);
}

export function applyUnifiedPatch(
  originalContent: string,
  patchText: string,
): PatchResult {
  const hunks = parseHunks(patchText);
  if (!hunks.length) {
    throw new Error(
      'No valid hunks found in patch. Ensure the patch uses standard unified diff format with @@ hunk headers.',
    );
  }
  const file = splitFileLines(originalContent);
  const located = locateHunks(file, hunks);
  if (!located.length) throw new Error('Patch has no added or removed lines.');

  const crlfCount = file.filter((line) => line.eol === '\r\n').length;
  const lfCount = file.filter((line) => line.eol === '\n').length;
  const crlf =
    crlfCount + lfCount > 0 ? crlfCount > lfCount : /^\+.*\r$/m.test(patchText);

  const marked = hunks.flatMap((hunk) =>
    hunk.lines.filter((line) => line.noNewline),
  );
  const endsWithNewline = marked.length
    ? marked.every((line) => line.kind === 'remove')
    : file.at(-1)?.eol !== '';

  const placed: (PlacedHunk | null)[] = hunks.map(() => null);
  const output: FileLine[] = [];
  let next = 0;
  for (const { index, lines, at, oldCount, start, end } of located) {
    if (start < next) {
      throw new Error(
        `Patch hunks overlap at line ${start + 1}: two hunks change the same lines. ` +
          'Combine them into one hunk.',
      );
    }
    output.push(...file.slice(next, start));
    const newAt = Math.max(0, output.length - (start - at));
    const before = output.length;
    next = start;
    for (const line of lines) {
      if (line.kind === 'add') output.push({ text: line.text, eol: null });
      else if (line.kind === 'context') output.push(file[next++]!);
      else next++;
    }
    const newCount = oldCount + (output.length - before) - (end - start);
    placed[index] = {
      oldStart: at + (oldCount ? 1 : 0),
      oldCount,
      newStart: newAt + (newCount ? 1 : 0),
      newCount,
    };
  }
  output.push(...file.slice(next));

  return {
    content: joinFileLines(output, crlf ? '\r\n' : '\n', endsWithNewline),
    hunks: placed,
  };
}

export function withPlacedHunkHeaders(
  patchText: string,
  hunks: (PlacedHunk | null)[],
): string {
  let index = 0;
  return patchText
    .split(/\r?\n/)
    .map((line) => {
      if (!line.startsWith('@@')) return line;
      const hunk = hunks[index++];
      return hunk
        ? `@@ -${hunk.oldStart},${hunk.oldCount} +${hunk.newStart},${hunk.newCount} @@`
        : line;
    })
    .join('\n');
}

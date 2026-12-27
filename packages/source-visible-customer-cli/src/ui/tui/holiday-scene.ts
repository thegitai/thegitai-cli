import type { HolidayLook } from '../../core/holiday.js';
import { displayWidth, line, span } from './text.js';
import type { TuiLine, TuiSpan } from './types.js';

const TREE = [
  '      *',
  '     /|\\',
  '   o/ | \\o',
  '    //o\\\\',
  '   / /|\\ \\',
  ' o/ o | o \\o',
  '    //o\\\\',
  '   / /|\\ \\',
  '  / / | \\ \\',
  'o/ o  |  o \\o',
  '      |',
  '      o',
] as const;
const TREE_COLS = 13;
const LABEL_GAP = '    ';
const INDENT = '  ';
const LIGHT_COLORS = ['red', 'yellow', 'cyan', 'green', 'magenta'] as const;
const LIGHTS = [...TREE.join('')].filter((cell) => cell === 'o').length;
const TWINKLE_MS = 650;
const NEW_YEAR_LINK_MS = 1300;
const NEW_YEAR_COMMIT_MS = 1700;

function label(branch: string, message: string): TuiSpan[] {
  return [
    span('(', { color: 'yellow' }),
    span('HEAD -> ', { color: 'cyan', bold: true }),
    span(branch, { color: 'green', bold: true }),
    span(')', { color: 'yellow' }),
    ...(message ? [span(` ${message}`, { bold: true })] : []),
  ];
}

function widest(options: TuiSpan[][], width: number): TuiSpan[] {
  return (
    options.find(
      (spans) => displayWidth(spans.map((part) => part.text).join('')) <= width,
    ) ?? []
  );
}

function treeLines(width: number, step: number): TuiLine[] {
  const dim = [(step * 3) % LIGHTS, (step * 7 + 4) % LIGHTS];
  let light = 0;
  return TREE.map((row, index) => {
    const spans = [...row].map((cell) => {
      if (cell === '*') return span('★', { color: 'yellow', bold: true });
      if (cell !== 'o') return span(cell, { color: 'green' });
      const id = light++;
      return span('●', {
        color: dim.includes(id) ? 'gray' : LIGHT_COLORS[id % LIGHT_COLORS.length]!,
      });
    });
    if (index > 0) return line(span(INDENT), ...spans);
    const beside = widest(
      [label('holidays', 'Happy holidays!'), [span('Happy holidays!', { bold: true })]],
      width - INDENT.length - TREE_COLS - LABEL_GAP.length,
    );
    const pad = ' '.repeat(TREE_COLS - row.length) + LABEL_GAP;
    return line(span(INDENT), ...spans, ...(beside.length > 0 ? [span(pad), ...beside] : []));
  });
}

function commitLine(branch: string, message: string, width: number): TuiLine {
  const spans = widest(
    [label(branch, message), [span(message || branch, { bold: true })]],
    width - INDENT.length - 2,
  );
  return line(span(`${INDENT}● `, { color: 'cyan', bold: true }), ...spans);
}

function newYearLines(now: Date, width: number, openMs: number): TuiLine[] {
  const year = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
  if (openMs < NEW_YEAR_LINK_MS) return [commitLine(String(year - 1), '', width)];
  const before = [
    line(span(`${INDENT}│`, { color: 'gray' })),
    line(span(`${INDENT}● ${year - 1}`, { color: 'gray' })),
  ];
  return openMs < NEW_YEAR_COMMIT_MS
    ? before
    : [commitLine(String(year), 'Happy New Year!', width), ...before];
}

export function holidaySceneStep(look: HolidayLook, openMs: number): number {
  if (look === 'winter') return Math.floor(openMs / TWINKLE_MS);
  return openMs < NEW_YEAR_LINK_MS ? 0 : openMs < NEW_YEAR_COMMIT_MS ? 1 : 2;
}

export function holidaySceneLines(
  look: HolidayLook,
  now: Date,
  width: number,
  rows: number,
  openMs: number,
): TuiLine[] {
  const lines =
    look === 'new-year'
      ? newYearLines(now, width, openMs)
      : width >= INDENT.length + TREE_COLS && rows >= TREE.length
        ? treeLines(width, holidaySceneStep(look, openMs))
        : [commitLine('holidays', 'Happy holidays!', width)];
  return lines.slice(0, rows);
}

import { createHash } from 'node:crypto';
import {
  closeSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  lstatSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import type { MemoryScope, MemoryTopic, MemoryTopicRef, MemoryTopicType } from '../api/contracts.js';
import { getClientStateDir } from '../client-state.js';
import { localTimestamp } from '../local-clock.js';
import { getSessionProjectKey } from '../project-key.js';

export const MEMORY_ENTRY_MAX_CHARS = 1_000;
export const MEMORY_TOPIC_MAX_CHARS = 12_000;
export const MEMORY_MAX_TOPICS_PER_SCOPE = 100;
const DESCRIPTION_MAX_CHARS = 200;
const INDEX_FILE = 'INDEX.md';
const TYPES: readonly MemoryTopicType[] = ['preference', 'correction', 'fact', 'decision'];
const LOCK_WAIT_MS = 5_000;
const LOCK_STALE_MS = 10_000;
const LOCK_RETRY_MS = 15;
const LOCK_BUSY_CODES = new Set(['EEXIST', 'EPERM', 'EACCES', 'EBUSY']);

export type MemorySaveResult =
  | { ok: true; topic: MemoryTopic; entry: { at: string; text: string }; created: boolean }
  | { ok: false; error: string };

export function memoryFolder(
  scope: MemoryScope,
  rootDir: string,
  env: NodeJS.ProcessEnv = process.env,
): string {
  const base = getClientStateDir(env);
  return scope === 'personal'
    ? path.join(base, 'memory')
    : path.join(base, 'projects', getSessionProjectKey(rootDir), 'memory');
}

export function memoryFolders(
  rootDir: string,
  env: NodeJS.ProcessEnv = process.env,
): Record<MemoryScope, string> {
  return { personal: memoryFolder('personal', rootDir, env), project: memoryFolder('project', rootDir, env) };
}

function settingsFile(env: NodeJS.ProcessEnv): string {
  return path.join(getClientStateDir(env), 'memory', 'settings.json');
}

function withMemoryLock<T>(env: NodeJS.ProcessEnv, mutate: () => T): T {
  const lockPath = path.join(getClientStateDir(env), 'memory', '.lock');
  mkdirSync(path.dirname(lockPath), { recursive: true, mode: 0o700 });
  const deadline = Date.now() + LOCK_WAIT_MS;
  for (;;) {
    try {
      closeSync(openSync(lockPath, 'wx', 0o600));
      break;
    } catch (error: any) {
      if (!LOCK_BUSY_CODES.has(error?.code)) throw error;
      try {
        if (Date.now() - statSync(lockPath).mtimeMs > LOCK_STALE_MS) rmSync(lockPath, { force: true });
      } catch {
      }
      if (Date.now() > deadline) throw new Error('Memory is busy. Try again in a moment.');
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, LOCK_RETRY_MS);
    }
  }
  try {
    return mutate();
  } finally {
    rmSync(lockPath, { force: true });
  }
}

function writeText(filePath: string, text: string): void {
  mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 });
  const tempPath = `${filePath}.${process.pid}.tmp`;
  writeFileSync(tempPath, text, { mode: 0o600 });
  renameSync(tempPath, filePath);
}

function oneLine(value: unknown, max = DESCRIPTION_MAX_CHARS): string {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function validTime(value: string | undefined): string {
  return value && !Number.isNaN(Date.parse(value)) ? value : '';
}

function entryStamp(timestamp: string): string {
  return timestamp.slice(0, 16).replace('T', ' ');
}

const TRAILING_FILLER = new Set(['a', 'an', 'and', 'as', 'at', 'be', 'by', 'for', 'from', 'in', 'is', 'it', 'of', 'on', 'or', 'that', 'the', 'this', 'to', 'with']);

function nameFromSentence(text: string): string {
  const words = text.toLowerCase().replace(/[^a-z0-9\s-]+/g, ' ').split(/\s+/).filter(Boolean).slice(0, 6);
  while (words.length > 1 && TRAILING_FILLER.has(words.at(-1)!)) words.pop();
  return words.join(' ');
}

export function memoryEntryId(scope: MemoryScope, name: string, entry: string): string {
  return createHash('sha256').update(JSON.stringify([scope, name, entry.trim()])).digest('hex').slice(0, 16);
}

function entryText(block: string): string {
  return block.trim().replace(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}: /, '');
}

export function topicNameFrom(value: unknown): string {
  const slug = String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
  if (!slug) return 'note';
  return slug === 'index' ? 'index-topic' : slug;
}

function parseTopic(name: string, scope: MemoryScope, content: string, modified: Date): MemoryTopic {
  const header: Record<string, string> = {};
  let body = content;
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  if (match) {
    for (const line of match[1]!.split(/\r?\n/)) {
      const colon = line.indexOf(':');
      if (colon > 0) header[line.slice(0, colon).trim().toLowerCase()] = line.slice(colon + 1).trim();
    }
    body = content.slice(match[0].length);
  }
  body = body.trim();
  const fallback = localTimestamp(modified);
  const created = validTime(header.created) || fallback;
  return {
    name,
    scope,
    description: oneLine(header.description) || oneLine(body.split('\n')[0]) || name,
    type: TYPES.includes(header.type as MemoryTopicType) ? (header.type as MemoryTopicType) : 'fact',
    created,
    updated: validTime(header.updated) || created,
    body,
  };
}

function renderTopic(topic: MemoryTopic): string {
  return [
    '---',
    `name: ${topic.name}`,
    `description: ${topic.description}`,
    `type: ${topic.type}`,
    `created: ${topic.created}`,
    `updated: ${topic.updated}`,
    '---',
    '',
    topic.body ?? '',
    '',
  ].join('\n');
}

function topicFile(folder: string, name: string): string {
  return path.join(folder, `${name}.md`);
}

function readScope(scope: MemoryScope, rootDir: string, env: NodeJS.ProcessEnv): MemoryTopic[] {
  const folder = memoryFolder(scope, rootDir, env);
  let files: string[];
  try {
    files = readdirSync(folder);
  } catch {
    return [];
  }
  const topics: MemoryTopic[] = [];
  for (const file of files) {
    if (!file.endsWith('.md') || file === INDEX_FILE) continue;
    const filePath = path.join(folder, file);
    try {
      const stat = lstatSync(filePath);
      if (!stat.isFile()) continue;
      topics.push(parseTopic(file.slice(0, -3), scope, readFileSync(filePath, 'utf8'), stat.mtime));
    } catch {
    }
  }
  return topics;
}

function byNewest(a: MemoryTopic, b: MemoryTopic): number {
  return (Date.parse(b.updated) || 0) - (Date.parse(a.updated) || 0);
}

function writeIndex(folder: string, topics: MemoryTopic[]): void {
  if (topics.length === 0) {
    rmSync(path.join(folder, INDEX_FILE), { force: true });
    return;
  }
  const lines = [...topics]
    .sort(byNewest)
    .map(
      (topic) =>
        `- [${topic.name}](${encodeURI(`${topic.name}.md`)}) - ${topic.description} (updated ${entryStamp(topic.updated)})`,
    );
  writeText(path.join(folder, INDEX_FILE), ['# Memory', '', ...lines, ''].join('\n'));
}

export function listMemoryTopics(
  rootDir: string,
  env: NodeJS.ProcessEnv = process.env,
): MemoryTopic[] {
  return [...readScope('project', rootDir, env).sort(byNewest), ...readScope('personal', rootDir, env).sort(byNewest)];
}

function enabledAt(file: string): boolean {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))?.enabled === true;
  } catch (error: any) {
    return error?.code === 'ENOENT';
  }
}

function projectSettingsFile(rootDir: string, env: NodeJS.ProcessEnv): string {
  return path.join(memoryFolder('project', rootDir, env), 'settings.json');
}

export function isProjectMemoryEnabled(rootDir: string, env: NodeJS.ProcessEnv = process.env): boolean {
  return enabledAt(projectSettingsFile(rootDir, env));
}

export function isMemoryEnabled(env: NodeJS.ProcessEnv = process.env, rootDir?: string): boolean {
  return enabledAt(settingsFile(env)) && (!rootDir || isProjectMemoryEnabled(rootDir, env));
}

export function setMemoryEnabled(enabled: boolean, env: NodeJS.ProcessEnv = process.env, rootDir?: string): void {
  const file = rootDir ? projectSettingsFile(rootDir, env) : settingsFile(env);
  writeText(file, JSON.stringify({ enabled }) + '\n');
}

export function collectMemoryRequest(
  rootDir: string,
  env: NodeJS.ProcessEnv = process.env,
): { memoryTopics?: MemoryTopicRef[] } {
  if (!isMemoryEnabled(env, rootDir)) return {};
  const memoryTopics = listMemoryTopics(rootDir, env).map(({ scope, name, type }) => ({ scope, name, type }));
  return { memoryTopics };
}

export function addMemoryEntry({
  rootDir,
  env = process.env,
  scope: rawScope,
  topic: rawTopic,
  text: rawText,
  description,
  type,
}: {
  rootDir: string;
  env?: NodeJS.ProcessEnv;
  scope?: unknown;
  topic?: unknown;
  text: unknown;
  description?: unknown;
  type?: unknown;
}): MemorySaveResult {
  const text = oneLine(rawText, Number.MAX_SAFE_INTEGER);
  if (!text) return { ok: false, error: 'A memory needs some text.' };
  if (text.length > MEMORY_ENTRY_MAX_CHARS) {
    return { ok: false, error: `One memory entry can be at most ${MEMORY_ENTRY_MAX_CHARS} characters.` };
  }
  const scope: MemoryScope = rawScope === 'personal' ? 'personal' : 'project';
  const folder = memoryFolder(scope, rootDir, env);
  try {
    return withMemoryLock(env, (): MemorySaveResult => {
      const topics = readScope(scope, rootDir, env);
      const requested = String(rawTopic ?? '').trim();
      const name = topics.some((topic) => topic.name === requested)
        ? requested
        : topicNameFrom(requested || nameFromSentence(text));
      const existing = topics.find((topic) => topic.name === name);
      if (!existing && topics.length >= MEMORY_MAX_TOPICS_PER_SCOPE) {
        return {
          ok: false,
          error: `Memory is full (${MEMORY_MAX_TOPICS_PER_SCOPE} topics). Add to an existing topic, or ask the user to remove some with /memory.`,
        };
      }
      const now = localTimestamp();
      const entry = { at: entryStamp(now), text };
      const base: MemoryTopic = existing ?? {
        name,
        scope,
        description: oneLine(description) || oneLine(text.split(/(?<=[.!?])\s/)[0]),
        type: TYPES.includes(type as MemoryTopicType) ? (type as MemoryTopicType) : 'fact',
        created: now,
        updated: now,
        body: '',
      };
      const before = base.body ?? '';
      if (before.split(/\n\s*\n/).some((block) => entryText(block) === text)) {
        return { ok: true, topic: base, entry, created: false };
      }
      const body = [before, `${entry.at}: ${text}`].filter(Boolean).join('\n\n');
      if (body.length > MEMORY_TOPIC_MAX_CHARS) {
        return {
          ok: false,
          error: `The topic ${base.name} is full (${MEMORY_TOPIC_MAX_CHARS} characters). Ask the user to tidy it with /memory.`,
        };
      }
      const topic: MemoryTopic = { ...base, updated: now, body };
      writeText(topicFile(folder, topic.name), renderTopic(topic));
      writeIndex(folder, [...topics.filter((item) => item.name !== topic.name), topic]);
      return { ok: true, topic, entry, created: !existing };
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

export function reviseMemoryEntry({
  rootDir,
  env = process.env,
  scope,
  name,
  entryId,
  action,
  text,
}: {
  rootDir: string;
  env?: NodeJS.ProcessEnv;
  scope: MemoryScope;
  name: string;
  entryId: string;
  action: 'replace' | 'remove';
  text?: string;
}): void {
  const replacement = oneLine(text, Number.MAX_SAFE_INTEGER);
  if (action === 'replace' && (!replacement || replacement.length > MEMORY_ENTRY_MAX_CHARS)) {
    throw new Error('A replacement needs between 1 and 1,000 characters.');
  }
  withMemoryLock(env, () => {
    const topics = readScope(scope, rootDir, env);
    const original = topics.find((topic) => topic.name === name);
    const entries = original?.body?.split(/\n\s*\n/) ?? [];
    const matches = entries.filter((entry) => memoryEntryId(scope, name, entry) === entryId);
    if (!original || matches.length !== 1) {
      throw new Error('Memory entry missing, ambiguous or changed. Recall the topic again.');
    }
    const updated = localTimestamp();
    const remaining = entries.filter((entry) => entry !== matches[0]);
    if (action === 'replace' && !remaining.some((entry) => entryText(entry) === replacement)) {
      remaining.push(`${entryStamp(updated)}: ${replacement}`);
    }
    const folder = memoryFolder(scope, rootDir, env);
    const otherTopics = topics.filter((topic) => topic.name !== name);
    if (!remaining.length) {
      rmSync(topicFile(folder, name));
      writeIndex(folder, otherTopics);
      return;
    }
    const body = remaining.join('\n\n');
    if (body.length > MEMORY_TOPIC_MAX_CHARS) throw new Error('The revised topic is too long.');
    const derived = oneLine(entryText(matches[0]!).split(/(?<=[.!?])\s/)[0]);
    const description = original.description === derived ? name : original.description;
    const revised = { ...original, description, updated, body };
    writeText(topicFile(folder, name), renderTopic(revised));
    writeIndex(folder, [...otherTopics, revised]);
  });
}

function findTopic(
  scope: MemoryScope,
  name: string,
  rootDir: string,
  env: NodeJS.ProcessEnv,
): MemoryTopic | undefined {
  return readScope(scope, rootDir, env).find((topic) => topic.name === name);
}

export function readMemoryTopicFile({
  rootDir,
  env = process.env,
  scope,
  name,
}: {
  rootDir: string;
  env?: NodeJS.ProcessEnv;
  scope: MemoryScope;
  name: string;
}): { path: string; content: string } {
  if (!findTopic(scope, name, rootDir, env)) throw new Error('That memory topic no longer exists.');
  const filePath = topicFile(memoryFolder(scope, rootDir, env), name);
  return { path: filePath, content: readFileSync(filePath, 'utf8') };
}

export function writeMemoryTopicFile({
  rootDir,
  env = process.env,
  scope,
  name,
  content,
}: {
  rootDir: string;
  env?: NodeJS.ProcessEnv;
  scope: MemoryScope;
  name: string;
  content: string;
}): MemoryTopic {
  return withMemoryLock(env, () => {
    const folder = memoryFolder(scope, rootDir, env);
    const topics = readScope(scope, rootDir, env);
    const existing = topics.find((topic) => topic.name === name);
    if (!existing) throw new Error('That memory topic no longer exists.');
    const parsed = parseTopic(name, scope, String(content), new Date());
    if (!parsed.body) throw new Error('A memory topic needs some text. Delete it instead.');
    if ((parsed.body ?? '').length > MEMORY_TOPIC_MAX_CHARS) {
      throw new Error(`A memory topic can be at most ${MEMORY_TOPIC_MAX_CHARS} characters.`);
    }
    const changed = parsed.body !== existing.body || parsed.description !== existing.description || parsed.type !== existing.type;
    const topic: MemoryTopic = {
      ...parsed,
      created: existing.created,
      updated: changed ? localTimestamp() : existing.updated,
    };
    writeText(topicFile(folder, name), renderTopic(topic));
    writeIndex(folder, [...topics.filter((item) => item.name !== name), topic]);
    return topic;
  });
}

export function deleteMemoryTopic({
  rootDir,
  env = process.env,
  scope,
  name,
}: {
  rootDir: string;
  env?: NodeJS.ProcessEnv;
  scope: MemoryScope;
  name: string;
}): boolean {
  return withMemoryLock(env, () => {
    const folder = memoryFolder(scope, rootDir, env);
    const topics = readScope(scope, rootDir, env);
    if (!topics.some((topic) => topic.name === name)) return false;
    rmSync(topicFile(folder, name), { force: true });
    writeIndex(folder, topics.filter((topic) => topic.name !== name));
    return true;
  });
}

export function searchMemoryTopics(
  rootDir: string,
  env: NodeJS.ProcessEnv,
  query: string,
  limit = 5,
): MemoryTopic[] {
  const topics = listMemoryTopics(rootDir, env);
  const key = query.trim();
  if (/^(project|personal)\//.test(key)) {
    return topics.filter((topic) => topic.scope + '/' + topic.name === key);
  }
  const terms = oneLine(query, 500).toLowerCase().split(' ').filter((term) => term.length > 1);
  if (terms.length === 0) return topics.slice(0, limit);
  return topics
    .map((topic) => {
      const title = `${topic.name} ${topic.description}`.toLowerCase();
      const body = (topic.body ?? '').toLowerCase();
      const score = terms.reduce(
        (total, term) => total + (title.includes(term) ? 2 : 0) + (body.includes(term) ? 1 : 0),
        0,
      );
      return { topic, score };
    })
    .filter((match) => match.score > 0)
    .sort((a, b) => b.score - a.score || byNewest(a.topic, b.topic))
    .slice(0, limit)
    .map((match) => match.topic);
}

import { addMemoryEntry, isMemoryEnabled, memoryEntryId, reviseMemoryEntry, searchMemoryTopics } from '../memory/store.js';
import type { ToolContext, ToolResponse } from './types.js';

const RECALL_BODY_CHARS = 4_000;

function memoryOff(): ToolResponse {
  return { ok: false, error: 'Memory is turned off.', failureCategory: 'permission_denied' };
}

export function rememberNote(context: ToolContext, args: any): ToolResponse {
  if (!isMemoryEnabled(context.env, context.rootDir)) return memoryOff();
  const scope = args?.scope ?? 'project';
  const action = args?.action ?? 'add';
  const topicName = String(args?.topic ?? '').trim();
  if (!topicName || /[/\\]/.test(topicName) || (scope !== 'project' && scope !== 'personal')) {
    return { ok: false, error: 'Provide the bare topic name and a separate valid scope.', failureCategory: 'invalid_argument' };
  }
  if (action === 'replace' || action === 'remove') {
    if (!args.entryId || (action === 'remove' && args.text)) {
      return { ok: false, error: 'Supply an entryId and provide text only for a replacement.', failureCategory: 'invalid_argument' };
    }
    try {
      reviseMemoryEntry({
        rootDir: context.rootDir,
        env: context.env,
        scope,
        name: topicName,
        entryId: args.entryId,
        action,
        text: args.text,
      });
      return { ok: true, topic: topicName, scope, action, output: 'Memory updated.' };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error), failureCategory: 'conflict' };
    }
  }
  if (action !== 'add' || args.entryId) {
    return { ok: false, error: 'Use add, replace or remove. Only changes need an entryId.', failureCategory: 'invalid_argument' };
  }
  const saved = addMemoryEntry({
    rootDir: context.rootDir,
    env: context.env,
    scope,
    topic: topicName,
    text: args?.text,
    description: args?.description,
    type: args?.kind,
  });
  if (!saved.ok) {
    return { ok: false, error: saved.error, failureCategory: 'invalid_argument' };
  }
  const { topic, entry } = saved;
  return {
    ok: true,
    topic: topic.name,
    scope: topic.scope,
    description: topic.description,
    type: topic.type,
    created: topic.created,
    updated: topic.updated,
    at: entry.at,
    text: entry.text,
    newTopic: saved.created,
    output: 'Saved to memory.',
  };
}

function entriesFor(entries: string[], blocks: string[], query: string): { body: string; omittedEntries: number } {
  const body = blocks.join('\n\n');
  if (body.length <= RECALL_BODY_CHARS) return { body, omittedEntries: 0 };
  const terms = query.toLowerCase().split(/\s+/).filter((term) => term.length > 1);
  const matching = entries.map((block, index) => ({ index, hit: terms.some((term) => block.toLowerCase().includes(term)) }));
  const order = [
    ...matching.filter((item) => item.hit).map((item) => item.index),
    ...matching.filter((item) => !item.hit).map((item) => item.index).reverse(),
  ];
  const kept = new Set<number>();
  let used = 0;
  for (const index of order) {
    const size = blocks[index]!.length + 2;
    if (used + size > RECALL_BODY_CHARS && kept.size > 0) continue;
    kept.add(index);
    used += size;
  }
  return {
    body: blocks.filter((_, index) => kept.has(index)).join('\n\n'),
    omittedEntries: blocks.length - kept.size,
  };
}

export function recallNotes(context: ToolContext, args: any): ToolResponse {
  if (!isMemoryEnabled(context.env, context.rootDir)) return memoryOff();
  const query = String(args?.query ?? '').trim();
  const matches = searchMemoryTopics(context.rootDir, context.env ?? process.env, query).map((topic) => {
    const entries = (topic.body ?? '').split(/\n\s*\n/).filter((block) => block.trim());
    const annotated = entries.map((entry) => `[entryId=${memoryEntryId(topic.scope, topic.name, entry)}] ${entry}`);
    const { body, omittedEntries } = query === topic.scope + '/' + topic.name
      ? { body: annotated.join('\n\n'), omittedEntries: 0 }
      : entriesFor(entries, annotated, query);
    return {
      topic: topic.name,
      scope: topic.scope,
      type: topic.type,
      created: topic.created,
      updated: topic.updated,
      body,
      ...(omittedEntries ? { omittedEntries } : {}),
    };
  });
  return { ok: true, query, matches };
}

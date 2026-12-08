export type ShortcutAction = 'cycleMode' | 'pasteImage' | 'backgroundJobs' | 'notifications' | 'pushToTalk';

export type ShortcutOverrides = Partial<Record<ShortcutAction, string[]>>;

const RESERVED_KEYS = ['Ctrl+C', 'Ctrl+H', 'Ctrl+I', 'Ctrl+J', 'Ctrl+M'];

export function defaultShortcuts(platform: NodeJS.Platform = process.platform): Record<ShortcutAction, string[]> {
  return {
    cycleMode: ['Shift+Tab'],
    pasteImage: platform === 'win32' ? ['Alt+V', 'Ctrl+V'] : ['Ctrl+V'],
    backgroundJobs: ['Ctrl+B'],
    notifications: ['Ctrl+G'],
    pushToTalk: ['Space'],
  };
}

export function shortcutLabel(id: ShortcutAction, overrides: ShortcutOverrides = {}, platform = process.platform): string {
  return (overrides[id] ?? defaultShortcuts(platform)[id]).join(' / ');
}

export function matchesShortcut(
  id: ShortcutAction,
  key: { input: string; ctrl: boolean; meta: boolean; shift: boolean; tab: boolean },
  overrides: ShortcutOverrides = {},
): boolean {
  const chord = key.tab
    ? key.shift && !key.ctrl && !key.meta ? 'Shift+Tab' : ''
    : key.input === ' ' && !key.ctrl && !key.meta
      ? 'Space'
      : key.ctrl !== key.meta && !key.shift && /^[a-z]$/i.test(key.input)
        ? `${key.ctrl ? 'Ctrl' : 'Alt'}+${key.input.toUpperCase()}`
        : '';
  return chord !== '' && (overrides[id] ?? defaultShortcuts()[id]).includes(chord);
}

export function parseShortcutFile(value: unknown, platform = process.platform): ShortcutOverrides {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Expected an object such as { "cycleMode": "Ctrl+T" }.');
  }
  const defaults = defaultShortcuts(platform);
  const overrides: ShortcutOverrides = {};
  for (const [name, setting] of Object.entries(value)) {
    if (name.startsWith('$')) continue;
    if (!Object.hasOwn(defaults, name)) {
      throw new Error(`Unknown action "${name}". Use ${Object.keys(defaults).join(', ')}.`);
    }
    const id = name as ShortcutAction;
    const list: unknown[] = Array.isArray(setting) ? setting : [setting];
    overrides[id] = [...new Set(list.map((raw) => {
      const match = typeof raw === 'string' ? /^\s*(ctrl|alt)\s*\+\s*([a-z])\s*$/i.exec(raw) : null;
      const key = match
        ? `${match[1]!.toLowerCase() === 'ctrl' ? 'Ctrl' : 'Alt'}+${match[2]!.toUpperCase()}`
        : defaults[id].find((item) => typeof raw === 'string' && item.toLowerCase() === raw.trim().toLowerCase());
      if (!key || RESERVED_KEYS.includes(key)) {
        throw new Error(`"${String(raw)}" can't be used for ${id}. Use Ctrl or Alt with a letter, like Ctrl+T (not Ctrl+C, H, I, J or M).`);
      }
      return key;
    }))];
    if (overrides[id]!.length === 0) throw new Error(`Give ${id} a key, like "Ctrl+T".`);
    if (id === 'pushToTalk' && overrides[id]!.length > 1) throw new Error('Give pushToTalk one key, like "Space" or "Ctrl+K".');
  }
  const owners = new Map<string, string>();
  for (const [id, keys] of Object.entries({ ...defaults, ...overrides })) {
    for (const key of keys) {
      if (owners.has(key)) throw new Error(`${key} is set for both ${owners.get(key)} and ${id}.`);
      owners.set(key, id);
    }
  }
  return overrides;
}

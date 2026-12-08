import { mkdirSync, readFileSync, unwatchFile, watchFile, writeFileSync } from 'node:fs';
import path from 'node:path';
import { getClientStateDir } from './client-state.js';
import { defaultShortcuts, parseShortcutFile, type ShortcutOverrides } from './keyboard-shortcuts.js';

export function keybindingsPath(env: NodeJS.ProcessEnv): string {
  return path.join(getClientStateDir(env), 'keybindings.json');
}

export function prepareKeybindings(file: string, platform: NodeJS.Platform = process.platform): void {
  mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const defaults = Object.entries(defaultShortcuts(platform)).map(([id, keys]) => [id, keys.length === 1 ? keys[0] : keys]);
  const content = {
    $docs: 'https://thegit.ai/docs/basics/keyboard-and-mouse#customize-cli-shortcuts',
    ...Object.fromEntries(defaults),
  };
  try {
    writeFileSync(file, JSON.stringify(content, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
}

export function watchKeybindings(
  file: string,
  update: (value: ShortcutOverrides) => void,
  error: (message: string) => void,
): () => void {
  function reload() {
    try {
      update(parseShortcutFile(JSON.parse(readFileSync(file, 'utf8'))));
    } catch (reason) {
      if ((reason as NodeJS.ErrnoException).code === 'ENOENT') update({});
      else error(`Could not apply ${file}: ${(reason as Error).message} Your previous keys still work.`);
    }
  }
  watchFile(file, { persistent: false, interval: 450 }, reload);
  reload();
  return () => unwatchFile(file, reload);
}

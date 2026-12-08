import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { getClientStateDir } from './client-state.js';






export type VoiceMode = 'hold' | 'tap';

export interface Preferences {

  notifications: boolean;
  voice: { enabled: boolean; mode: VoiceMode; hints: number };
}

export const DEFAULT_PREFERENCES: Preferences = {
  notifications: true,
  voice: { enabled: false, mode: 'hold', hints: 0 },
};

export function getPreferencesPath(env: NodeJS.ProcessEnv = process.env): string {
  return path.join(getClientStateDir(env), 'prefs.json');
}

export function readPreferences(env: NodeJS.ProcessEnv = process.env): Preferences {
  const filePath = getPreferencesPath(env);
  if (!existsSync(filePath)) return { ...DEFAULT_PREFERENCES, voice: { ...DEFAULT_PREFERENCES.voice } };
  try {
    const parsed = JSON.parse(readFileSync(filePath, 'utf8')) as Partial<Preferences>;
    return {



      notifications:
        parsed.notifications === false ? false : DEFAULT_PREFERENCES.notifications,
      voice: {
        enabled: parsed.voice?.enabled === true,
        mode: parsed.voice?.mode === 'tap' ? 'tap' : 'hold',
        hints: Number.isInteger(parsed.voice?.hints) ? Math.max(0, parsed.voice!.hints) : 0,
      },
    };
  } catch {
    return { ...DEFAULT_PREFERENCES, voice: { ...DEFAULT_PREFERENCES.voice } };
  }
}

export function writePreferences(
  preferences: Preferences,
  env: NodeJS.ProcessEnv = process.env,
): void {
  const filePath = getPreferencesPath(env);
  mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 });


  const tempPath = `${filePath}.${process.pid}.tmp`;
  try {
    writeFileSync(tempPath, `${JSON.stringify(preferences, null, 2)}\n`, {
      encoding: 'utf8',
      mode: 0o600,
    });
    renameSync(tempPath, filePath);
  } catch (error) {
    rmSync(tempPath, { force: true });
    throw error;
  }
}

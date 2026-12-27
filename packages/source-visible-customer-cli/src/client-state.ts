import {
  constants,
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  realpathSync,
  renameSync,
  rmSync,
  rmdirSync,
  statSync,
  symlinkSync,
  unlinkSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const STORE_DIR = 'thegitai';
const WINDOWS_STORE_DIR = '.thegitai';
const LEFT_BEHIND = new Set([
  'computer',
  'browser',
  'browser-bridge-host.bat',
  'ai.thegit.browser_bridge.json',
]);
const LOGIN_FILE = 'auth.json';
const INSTALL_FILE = 'install-id';

const checkedMoves = new Set<string>();

function readInstallId(dir: string): string | null | undefined {
  try {
    return readFileSync(path.join(dir, INSTALL_FILE), 'utf8').trim() || null;
  } catch (error: any) {
    return error?.code === 'ENOENT' ? null : undefined;
  }
}

function isSameEntry(a: string, b: string): boolean {
  const first = statSync(a, { bigint: true });
  const second = statSync(b, { bigint: true });
  return first.dev === second.dev && first.ino === second.ino;
}

function overlaps(a: string, b: string): boolean {
  const relative = path.relative(realpathSync.native(a), realpathSync.native(b));
  const outside = relative.split(path.sep);
  return !path.isAbsolute(relative) && (outside[0] !== '..' || outside.every((part) => part === '..'));
}

function linkTo(source: string, target: string): void {
  symlinkSync(realpathSync.native(source), target, statSync(source).isDirectory() ? 'junction' : 'file');
}

function moveLink(source: string, target: string): void {
  if (path.isAbsolute(readlinkSync(source))) {
    renameSync(source, target);
    return;
  }
  linkTo(source, target);
  unlinkSync(source);
}

function removeOlderCopy(source: string, target: string): void {
  if (!existsSync(source) || !existsSync(target)) return;
  if (statSync(target).isFile() && !isSameEntry(source, target)) rmSync(source, { force: true });
}

function setNoteAside(source: string, target: string): void {
  if (path.basename(source) === 'INDEX.md' || readFileSync(source).equals(readFileSync(target))) {
    rmSync(source, { force: true });
    return;
  }
  renameSync(source, `${source}.${Math.trunc(statSync(source).mtimeMs)}.old`);
}

function moveFile(source: string, target: string): void {
  try {
    renameSync(source, target);
  } catch (error: any) {
    if (error?.code !== 'EXDEV') throw error;
    const temporary = `${target}.${process.pid}.tmp`;
    copyFileSync(source, temporary);
    renameSync(temporary, target);
    rmSync(source, { force: true });
  }
}

function moveEntry(source: string, target: string, replaceOlder: boolean): void {
  try {
    const entry = lstatSync(source);
    const linked = entry.isSymbolicLink();
    if (linked && !lstatSync(target, { throwIfNoEntry: false })) {
      moveLink(source, target);
      return;
    }
    if (existsSync(target) && isSameEntry(source, target)) return;
    if (linked && (!statSync(source).isDirectory() || overlaps(source, target))) return;
    if (!linked && !entry.isDirectory()) {
      if (/\.(tmp|lock|old)$/.test(source)) return;
      if (existsSync(target)) {
        const kept = statSync(target);
        if (!kept.isFile()) return;
        if (!replaceOlder) {
          if (source.endsWith('.md')) setNoteAside(source, target);
          return;
        }
        if (entry.mtimeMs <= kept.mtimeMs) {
          rmSync(source, { force: true });
          return;
        }
      }
      moveFile(source, target);
      return;
    }
    mkdirSync(target, { recursive: true, mode: 0o700 });
    for (const name of readdirSync(source)) {
      moveEntry(path.join(source, name), path.join(target, name), replaceOlder);
    }
    if (!linked) rmdirSync(source);
  } catch {
    return;
  }
}

function moveLogin(from: string, to: string): void {
  const previous = readInstallId(from);
  const current = readInstallId(to);
  if (previous === undefined || current === undefined) return;
  if (current !== null && current !== previous) return;
  const oldId = path.join(from, INSTALL_FILE);
  const oldLogin = path.join(from, LOGIN_FILE);
  const login = path.join(to, LOGIN_FILE);
  try {
    if (previous !== null && current === null) {
      copyFileSync(oldId, path.join(to, INSTALL_FILE), constants.COPYFILE_EXCL);
    }
    moveEntry(oldLogin, login, false);
    removeOlderCopy(oldLogin, login);
    if (!existsSync(oldLogin)) removeOlderCopy(oldId, path.join(to, INSTALL_FILE));
  } catch {
    return;
  }
}

function linkRelocatedFolder(source: string, target: string): boolean {
  try {
    if (!statSync(source).isDirectory() || lstatSync(target, { throwIfNoEntry: false })) return false;
    linkTo(source, target);
    return true;
  } catch {
    return false;
  }
}

export function moveClientState(from: string, to: string): void {
  let names: string[];
  let relocated: boolean;
  try {
    relocated = lstatSync(from).isSymbolicLink();
    names = readdirSync(from).filter((name) => !LEFT_BEHIND.has(name));
    if (names.length === 0) return;
    mkdirSync(to, { recursive: true, mode: 0o700 });
    if (isSameEntry(from, to)) return;
  } catch {
    return;
  }
  moveLogin(from, to);
  for (const name of names) {
    if (name === LOGIN_FILE || name === INSTALL_FILE) continue;
    const source = path.join(from, name);
    const target = path.join(to, name);
    if (relocated && linkRelocatedFolder(source, target)) continue;
    moveEntry(source, target, name === 'sessions');
  }
}

function previousWindowsStateDir(env: NodeJS.ProcessEnv): string {
  const home = env.USERPROFILE || os.homedir();
  return path.join(env.LOCALAPPDATA || path.join(home, 'AppData', 'Local'), STORE_DIR);
}

function windowsStateDir(env: NodeJS.ProcessEnv): string {
  const target = path.join(env.USERPROFILE || os.homedir(), WINDOWS_STORE_DIR);
  const previous = previousWindowsStateDir(env);
  const key = `${previous}|${target}`;
  if (!checkedMoves.has(key)) {
    checkedMoves.add(key);
    moveClientState(previous, target);
  }
  return target;
}

export function getClientStateDir(
  env: NodeJS.ProcessEnv = process.env,
): string {
  const configured = String(env.THEGITAI_STATE_DIR ?? env.THEGITAI_SESSION_DIR ?? '').trim();
  if (configured) {
    return path.resolve(configured);
  }
  if (process.platform === 'win32') return windowsStateDir(env);
  const stateHome = String(env.XDG_STATE_HOME ?? '').trim();
  return path.join(
    stateHome || path.join(os.homedir(), '.local', 'state'),
    STORE_DIR,
  );
}

export function movedStatePath(file: string, env: NodeJS.ProcessEnv = process.env): string {
  if (process.platform !== 'win32' || !path.isAbsolute(file) || existsSync(file)) return file;
  const relative = path.relative(previousWindowsStateDir(env), file);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) return file;
  const moved = path.join(getClientStateDir(env), relative);
  return existsSync(moved) ? moved : file;
}

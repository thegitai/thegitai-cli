import { spawn } from 'node:child_process';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface OpenUrlCommand {
  command: string;
  args: string[];
}

export function resolveOpenUrlCommand(
  url: string,
  platform: NodeJS.Platform = process.platform,
): OpenUrlCommand {
  const parsed = new URL(url);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// links can be opened.');
  }

  const href = parsed.href;
  if (platform === 'darwin') {
    return { command: 'open', args: [href] };
  }
  if (platform === 'win32') {
    return { command: 'rundll32', args: ['url.dll,FileProtocolHandler', href] };
  }
  return { command: 'xdg-open', args: [href] };
}

export async function openUrl(
  url: string,
  platform: NodeJS.Platform = process.platform,
): Promise<boolean> {
  const { command, args } = resolveOpenUrlCommand(url, platform);
  return await new Promise<boolean>((resolve) => {
    const child = spawn(command, args, {
      stdio: 'ignore',
    });
    let settled = false;
    const finish = (opened: boolean) => {
      if (settled) return;
      settled = true;
      resolve(opened);
    };
    child.once('error', () => finish(false));
    child.once('exit', (code) => finish(code === 0));
  });
}

export function isWebLink(url: string): boolean {
  return /^https?:\/\//i.test(String(url ?? '').trim());
}

export function localLinkPath(target: string, projectRoot: string): string {
  let raw = String(target ?? '').trim();
  let lineSuffix = '';
  const hash = raw.indexOf('#');
  if (hash !== -1) {
    const line = /^L(\d+)/.exec(raw.slice(hash + 1));
    if (line) lineSuffix = `:${line[1]}`;
    raw = raw.slice(0, hash);
  }
  if (/^file:/i.test(raw)) {
    try {
      return fileURLToPath(raw) + lineSuffix;
    } catch {
      return raw + lineSuffix;
    }
  }
  let path = raw;
  try {
    path = decodeURIComponent(raw);
  } catch {
    path = raw;
  }
  if (path === '~' || path.startsWith('~/')) {
    path = join(homedir(), path.slice(1));
  }
  return resolve(projectRoot, path) + lineSuffix;
}

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const NO_DEVICE_ID = 'none';

let cached: string | null | undefined;

function commandOutput(file: string, args: string[]): string {
  return execFileSync(file, args, {
    encoding: 'utf8',
    timeout: 3000,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'ignore'],
  });
}

function readLinuxMachineId(): string {
  for (const file of ['/etc/machine-id', '/var/lib/dbus/machine-id']) {
    try {
      const value = readFileSync(file, 'utf8').trim();
      if (/^[a-f0-9]{32}$/i.test(value)) return value;
    } catch {
      continue;
    }
  }
  return NO_DEVICE_ID;
}

function readSystemId(): string | null {
  try {
    if (process.platform === 'linux') return readLinuxMachineId();
    if (process.platform === 'darwin') {
      const output = commandOutput('/usr/sbin/ioreg', ['-rd1', '-c', 'IOPlatformExpertDevice']);
      return output.match(/"IOPlatformUUID"\s*=\s*"([^"]+)"/)?.[1] ?? null;
    }
    if (process.platform === 'win32') {
      const reg = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'reg.exe');
      const output = commandOutput(reg, [
        'query',
        'HKLM\\SOFTWARE\\Microsoft\\Cryptography',
        '/v',
        'MachineGuid',
        '/reg:64',
      ]);
      return output.match(/MachineGuid\s+REG_SZ\s+(\S+)/i)?.[1] ?? null;
    }
  } catch {
    return null;
  }
  return null;
}

export function getDeviceId(): string | null {
  if (cached !== undefined) return cached;
  const id = readSystemId();
  if (id === null || id === NO_DEVICE_ID) return (cached = id);
  return (cached = createHash('sha256')
    .update(`thegitai-device:${id.toLowerCase()}`)
    .digest('hex')
    .slice(0, 32));
}

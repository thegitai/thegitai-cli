import chalk from './colors.js';
import {
  chmodSync,
  closeSync,
  constants,
  existsSync,
  fchmodSync,
  fstatSync,
  ftruncateSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  readSync,
  realpathSync,
  unlinkSync,
  writeFileSync,
} from 'fs';
import path from 'path';
import { createInterface } from 'readline';
import { runCommand } from './executor.js';
import {
  ensureSessionScratchDir,
  isInsideTheGitAiScratch,
  isWithinSessionScratchDir,
} from './scratch-dir.js';
import { isInsidePersonalSkills } from './skills/discovery.js';
import { isTuiMode } from './runtime-mode.js';
import { truncate } from './utils.js';

export function renderDiffPreview(filePath: string, patchText: string): void {
  if (isTuiMode()) return;
  console.log(chalk.bold(`\n  📋 Patch preview for ${filePath}:`));
  for (const line of patchText.split('\n')) {
    if (line.startsWith('+++ ') || line.startsWith('--- ')) {
      console.log(chalk.bold(line));
    } else if (line.startsWith('@@')) {
      console.log(chalk.cyan(line));
    } else if (line.startsWith('+')) {
      console.log(chalk.green(line));
    } else if (line.startsWith('-')) {
      console.log(chalk.red(line));
    } else {
      console.log(chalk.dim(line));
    }
  }
  console.log();
}

function normalizeRoot(rootDir: string): string {
  return path.resolve(rootDir);
}

function expandScratchPath(filePath: string): string {
  const match = filePath.match(
    /^(?:\$THEGITAI_SCRATCH_DIR|\$\{THEGITAI_SCRATCH_DIR\})(?:[\\/](.*))?$/,
  );
  if (!match) return filePath;
  const root = ensureSessionScratchDir();
  return match[1] ? path.join(root, match[1]) : root;
}





export type ProjectPathKind = 'project' | 'scratch' | 'skills' | 'outside';

export function classifyProjectPath(
  rootDir: string,
  filePath: string,
): ProjectPathKind {
  const absRoot = normalizeRoot(rootDir);
  const absPath = path.resolve(absRoot, expandScratchPath(filePath));
  if (isWithinSessionScratchDir(absPath)) {
    return absPath !== path.resolve(ensureSessionScratchDir()) &&
      isInsideTheGitAiScratch(absPath)
      ? 'scratch'
      : 'outside';
  }
  const relative = path.relative(absRoot, absPath);
  if (!relative.startsWith('..') && !path.isAbsolute(relative)) {
    return 'project';
  }
  if (isInsidePersonalSkills(absPath)) return 'skills';
  return 'outside';
}

export function resolveProjectPath(rootDir: string, filePath: string): string {
  const absRoot = normalizeRoot(rootDir);
  const absPath = path.resolve(absRoot, expandScratchPath(filePath));
  if (classifyProjectPath(rootDir, filePath) === 'outside') {
    throw new Error(
      `Refusing to access path outside the project root: ${filePath}. Allowed locations are the project root and the session scratch directory ($THEGITAI_SCRATCH_DIR).`,
    );
  }
  return absPath;
}




function mkdirForWrite(absPath: string, scratchPath: boolean): void {
  const parent = path.dirname(absPath);
  if (!scratchPath) {
    mkdirSync(parent, { recursive: true });
    return;
  }
  const scratchRoot = path.resolve(ensureSessionScratchDir());
  const relative = path.relative(scratchRoot, parent);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error(`Refusing to create a directory outside the session scratch root: ${parent}`);
  }
  let current = scratchRoot;
  for (const segment of relative.split(path.sep).filter(Boolean)) {
    current = path.join(current, segment);
    try {
      mkdirSync(current, { mode: 0o700 });
    } catch (error: any) {
      if (error?.code !== 'EEXIST') throw error;
    }
    const stat = lstatSync(current);
    if (stat.isSymbolicLink() || !stat.isDirectory()) {
      throw new Error(`Refusing to traverse unsafe scratch directory: ${current}`);
    }
    if (process.platform !== 'win32') chmodSync(current, 0o700);
  }
}

function writeScratchFile(absPath: string, content: string | Buffer): void {
  const scratchRoot = realpathSync(ensureSessionScratchDir());
  const parent = realpathSync(path.dirname(absPath));
  const relativeParent = path.relative(scratchRoot, parent);
  if (relativeParent.startsWith('..') || path.isAbsolute(relativeParent)) {
    throw new Error(`Refusing to write through an unsafe scratch directory: ${absPath}`);
  }
  const verifiedPath = path.join(parent, path.basename(absPath));
  const noFollow = typeof constants.O_NOFOLLOW === 'number' ? constants.O_NOFOLLOW : 0;
  const fd = openSync(
    verifiedPath,
    constants.O_WRONLY | constants.O_CREAT | noFollow,
    0o600,
  );
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.nlink > 1) {
      throw new Error(`Refusing to write an unsafe scratch file: ${absPath}`);
    }
    ftruncateSync(fd, 0);
    if (process.platform !== 'win32') fchmodSync(fd, 0o600);
    writeFileSync(fd, content);
  } finally {
    closeSync(fd);
  }
}

export function writeProjectFile(
  rootDir: string,
  filePath: string,
  content: string,
): { absPath: string; changed: boolean } {
  const absPath = resolveProjectPath(rootDir, filePath);
  const scratchPath = classifyProjectPath(rootDir, filePath) === 'scratch';
  if (existsSync(absPath)) {
    try {
      const existingContent = readFileSync(absPath, 'utf-8');
      if (existingContent === content) {
        return { absPath, changed: false };
      }
    } catch {

    }
  }
  mkdirForWrite(absPath, scratchPath);
  if (scratchPath) {
    writeScratchFile(absPath, content);
  } else {
    writeFileSync(absPath, content, 'utf-8');
  }
  return { absPath, changed: true };
}

export function writeProjectFileBuffer(
  rootDir: string,
  filePath: string,
  content: Buffer,
): { absPath: string; changed: boolean } {
  const absPath = resolveProjectPath(rootDir, filePath);
  const scratchPath = classifyProjectPath(rootDir, filePath) === 'scratch';
  if (existsSync(absPath)) {
    try {
      const existingContent = readFileSync(absPath);
      if (existingContent.equals(content)) {
        return { absPath, changed: false };
      }
    } catch {

    }
  }
  mkdirForWrite(absPath, scratchPath);
  if (scratchPath) {
    writeScratchFile(absPath, content);
  } else {
    writeFileSync(absPath, content);
  }
  return { absPath, changed: true };
}











const MAX_DELETED_CONTENT_BYTES = 64 * 1024;

const DELETED_BINARY_SNIFF_BYTES = 4096;







function headHasNulByte(absPath: string): boolean {
  const chunk = Buffer.allocUnsafe(DELETED_BINARY_SNIFF_BYTES);
  let fd: number | null = null;
  try {
    fd = openSync(absPath, 'r');
    const read = readSync(fd, chunk, 0, chunk.length, 0);
    return read > 0 && chunk.subarray(0, read).includes(0);
  } catch {
    return false;
  } finally {
    if (fd !== null) closeSync(fd);
  }
}

export interface DeletedFileResult {
  deleted: boolean;
  absPath: string;

  bytes?: number;
  content?: string;
  contentOmitted?: 'binary' | 'too_large';
}

export function deleteProjectFile(
  rootDir: string,
  filePath: string,
): DeletedFileResult {
  const absPath = resolveProjectPath(rootDir, filePath);
  if (!existsSync(absPath)) {
    return { deleted: false, absPath };
  }
  let bytes: number | undefined;
  let content: string | undefined;
  let contentOmitted: 'binary' | 'too_large' | undefined;
  try {
    const stat = lstatSync(absPath);
    if (!stat.isSymbolicLink()) {
      bytes = stat.size;
      if (stat.size > MAX_DELETED_CONTENT_BYTES) {
        contentOmitted = headHasNulByte(absPath) ? 'binary' : 'too_large';
      } else {
        const buffer = readFileSync(absPath);


        if (buffer.includes(0)) contentOmitted = 'binary';
        else content = buffer.toString('utf-8');
      }
    }
  } catch {
    bytes = undefined;
    content = undefined;
    contentOmitted = undefined;
  }
  unlinkSync(absPath);
  return {
    deleted: true,
    absPath,
    ...(bytes === undefined ? {} : { bytes }),
    ...(content === undefined ? {} : { content }),
    ...(contentOmitted === undefined ? {} : { contentOmitted }),
  };
}

export function readProjectFile(rootDir: string, filePath: string): string {
  const absPath = resolveProjectPath(rootDir, filePath);
  if (!existsSync(absPath)) {
    throw new Error(`File does not exist: ${filePath}`);
  }
  return readFileSync(absPath, 'utf-8');
}

function confirm(question: string): Promise<boolean> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.toLowerCase().startsWith('y'));
    });
  });
}

export interface ChangeOperation {
  action: 'create' | 'update' | 'delete' | 'run';
  filePath?: string;
  content?: string;
  command?: string;
}

export async function applyChanges(
  operations: ChangeOperation[],
  rootDir: string,
  {
    autoYes = false,
  }: {
    autoYes?: boolean;
  } = {},
): Promise<void> {
  const silent = isTuiMode();
  if (!operations.length) {
    if (!silent) console.log(chalk.yellow('\n⚠  No changes to apply.'));
    return;
  }
  const fileOps = operations.filter((op) => op.action !== 'run');
  const cmdOps = operations.filter((op) => op.action === 'run');
  if (!silent) console.log(
    chalk.bold(
      `\n📝 Applying ${fileOps.length} file change(s) and ${cmdOps.length} command(s):\n`,
    ),
  );
  for (const op of operations) {
    switch (op.action) {
      case 'create':
      case 'update': {
        if (op.filePath && op.content !== undefined) {
          writeProjectFile(rootDir, op.filePath, op.content);
          const icon = op.action === 'create' ? '✨' : '✏️ ';
          const label = op.action === 'create' ? 'Created' : 'Updated';
          if (!silent) console.log(chalk.green(`  ${icon} ${label}: ${op.filePath}`));
        }
        break;
      }

      case 'delete': {
        if (op.filePath) {
          try {
            const result = deleteProjectFile(rootDir, op.filePath);
            if (result.deleted) {
              if (!silent) console.log(chalk.red(`  🗑️  Deleted: ${op.filePath}`));
            } else {
              if (!silent) console.log(
                chalk.yellow(
                  `  ⚠  Could not delete ${op.filePath}: file not found`,
                ),
              );
            }
          } catch (err: any) {
            if (!silent) console.log(
              chalk.yellow(
                `  ⚠  Could not delete ${op.filePath}: ${err.message}`,
              ),
            );
          }
        }
        break;
      }
      case 'run': {
        if (op.command) {
          if (!silent) console.log(chalk.bold.yellow(`\n  ⚡ Command: ${op.command}`));
          if (!autoYes) {
            const proceed = await confirm(
              chalk.yellow(`  ⚠  Run this command? [y/N] `),
            );
            if (!proceed) {
              if (!silent) console.log(chalk.dim(`  ⏭  Skipped: ${op.command}`));
              break;
            }
          }
          const result = await runCommand(op.command, rootDir);
          if (result.exitCode !== 0) {
            if (!silent) console.log(
              chalk.red(
                `  ⚠  Command failed (exit ${result.exitCode}). Continuing…`,
              ),
            );
            if (!silent && result.output) {
              console.log(chalk.dim(truncate(result.output, 1000)));
            }
          }
        }
        break;
      }
      default:
        if (!silent) console.log(
          chalk.yellow(`  ⚠  Unknown action "${(op as any).action}"`),
        );
    }
  }
  if (!silent) console.log(chalk.bold.green('\n✅ All operations complete.\n'));
}

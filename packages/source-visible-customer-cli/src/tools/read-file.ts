import { existsSync, readFileSync } from 'fs';
import path from 'path';
import {
  normalizeProjectRelativePath,
  shouldIgnoreArtifactPath,
} from '../artifact-policy.js';
import {
  buildSecretFilePreview,
  isDotenvLikePath,
  looksLikeEditableDotenv,
  shouldUseSecretFilePreview,
} from '../secret-preview.js';
import { movedStatePath } from '../client-state.js';
import { isSessionStorePath } from '../core/session-image-store.js';
import { readProjectFile } from '../patcher.js';
import { isWithinSessionScratchDir } from '../scratch-dir.js';
import { repairFilePath } from './path-suggest.js';
import {
  dotenvFitsRedactionBudget,
  getCurrentFileHash,
  recordReadCoverage,
  redactContentWithStableTokens,
  redactDotenvWithStableTokens,
} from '../session-safety.js';
import { readFileRange } from '../utils.js';
import { ToolContext, ToolResponse } from './types.js';
import { IMAGE_MIME_BY_EXT } from '../core/image-limits.js';
import { readImageFile } from './read-image-file.js';
import { getGeneratedImagesDir } from './save-generated-image.js';
import { isSkillsRelativePath } from '../skills/discovery.js';

const MAX_FILE_READ_CHARS = 12000;
const DOCUMENT_EXTENSIONS = new Set(['.pdf', '.xlsx', '.docx']);

function isChatImagePath(rootDir: string, filePath: string): boolean {
  const resolved = path.resolve(rootDir, filePath);
  return (
    Boolean(IMAGE_MIME_BY_EXT[path.extname(resolved).toLowerCase()]) &&
    (isSessionStorePath(resolved) || path.dirname(resolved) === getGeneratedImagesDir())
  );
}

function currentImagePath(rootDir: string, filePath: string): string {
  const moved = movedStatePath(filePath);
  return isChatImagePath(rootDir, moved) ? moved : filePath;
}

export async function readFile(
  context: ToolContext | string,
  args: {
    filePath?: string;
    startLine?: number;
    endLine?: number;
  },
): Promise<ToolResponse> {
  const rootDir = typeof context === 'string' ? context : context.rootDir;
  const safety = typeof context === 'string' ? undefined : context.safety;
  const filePath = repairFilePath(rootDir, currentImagePath(rootDir, String(args.filePath ?? '').trim()));
  if (!filePath) {
    return { ok: false, error: 'filePath is required' };
  }
  const projectPath = normalizeProjectRelativePath(rootDir, filePath);
  const scratchPath =
    path.isAbsolute(filePath) && isWithinSessionScratchDir(filePath);

  if (!projectPath && !path.isAbsolute(filePath)) {
    return {
      ok: false,
      error: `Refusing to access path outside the project root: ${filePath}`,
    };
  }

  if (
    projectPath &&
    shouldIgnoreArtifactPath(projectPath) &&
    !isSkillsRelativePath(projectPath) &&
    !isChatImagePath(rootDir, filePath)
  ) {
    return {
      ok: false,
      error: 'This path is not permitted.',
    };
  }
  const documentExt = path.extname(projectPath ?? filePath).toLowerCase();
  if (DOCUMENT_EXTENSIONS.has(documentExt)) {
    return {
      ok: false,
      error: `Use read_document for ${documentExt} files.`,
      failureCategory: 'invalid_argument',
    };
  }


  if (IMAGE_MIME_BY_EXT[documentExt] && typeof context !== 'string') {
    return readImageFile(context, { path: filePath });
  }
  let content: string;
  if (projectPath || scratchPath) {
    try {
      content = readProjectFile(rootDir, filePath);
    } catch (err: any) {
      const message = String(err?.message ?? err);
      const notFound = /^File does not exist:/.test(message);
      return {
        ok: false,
        error: message,
        ...(notFound ? { failureCategory: 'not_found' as const } : {}),
      };
    }
  } else {
    const absPath = path.resolve(filePath);
    if (!existsSync(absPath)) {
      return {
        ok: false,
        error: `File does not exist: ${filePath}`,
        failureCategory: 'not_found',
      };
    }
    try {
      content = readFileSync(absPath, 'utf-8');
    } catch (err: any) {
      return { ok: false, error: err.message };
    }
  }

  const previewPath = projectPath ?? filePath;




  const editableDotenv =
    Boolean(projectPath) &&
    Boolean(safety) &&
    isDotenvLikePath(previewPath) &&
    looksLikeEditableDotenv(content) &&
    dotenvFitsRedactionBudget(content);
  if (shouldUseSecretFilePreview(previewPath, content) && !editableDotenv) {
    return {
      ok: true,
      ...buildSecretFilePreview(previewPath, content),
    };
  }

  const range = readFileRange(
    content,
    args.startLine ? Number(args.startLine) : undefined,
    args.endLine ? Number(args.endLine) : undefined,
  );
  const hash = projectPath ? getCurrentFileHash(rootDir, filePath) : null;
  const redacted =
    projectPath && safety
      ? editableDotenv
        ? redactDotenvWithStableTokens(safety, range.content, projectPath, hash)
        : redactContentWithStableTokens(safety, range.content, projectPath, hash)
      : { content: range.content, tokens: [] };
  const contentTruncated = redacted.content.length > MAX_FILE_READ_CHARS;
  const head = redacted.content.slice(0, MAX_FILE_READ_CHARS);
  const lastBreak = contentTruncated ? head.lastIndexOf('\n') : -1;
  const lineCut = contentTruncated && lastBreak < 0;
  const deliveredContent = !contentTruncated
    ? redacted.content
    : lineCut
      ? head
      : head.slice(0, lastBreak);
  const deliveredEndLine = contentTruncated
    ? Math.min(
        range.endLine,
        range.startLine + deliveredContent.split('\n').length - 1,
      )
    : range.endLine;
  const continueNote = !contentTruncated
    ? ''
    : lineCut
      ? `\n... (line ${range.startLine} is longer than ${MAX_FILE_READ_CHARS} characters and only its start is shown; read the rest of that line with run_command or grep_code${range.startLine < range.totalLines ? `, and continue the file with startLine ${range.startLine + 1}` : ''})`
      : `\n... (truncated after line ${deliveredEndLine} of ${range.totalLines}; call read_file with startLine ${deliveredEndLine + 1} to continue)`;
  const fullFile =
    range.startLine === 1 &&
    deliveredEndLine === range.totalLines &&
    !contentTruncated;
  if (projectPath && safety && !lineCut) {
    recordReadCoverage(safety, {
      filePath: projectPath,
      hash,
      fullFile,
      startLine: range.startLine,
      endLine: deliveredEndLine,
      totalLines: range.totalLines,
      createdAt: new Date().toISOString(),
    });
  }
  return {
    ok: true,
    filePath: projectPath ?? filePath,
    totalLines: range.totalLines,
    startLine: range.startLine,
    endLine: deliveredEndLine,
    content: `${deliveredContent}${continueNote}`,
    contentHash: hash,
    readCoverage: {
      fullFile,
      hash,
      cacheStatus: 'fresh',
      contentTruncated,
    },
    redactionTokens: redacted.tokens,
  };
}

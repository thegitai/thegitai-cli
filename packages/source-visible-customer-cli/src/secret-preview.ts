import path from 'node:path';
import { isSensitiveProjectPath } from './artifact-policy.js';

export const SECRET_FILE_REDACTION = '[REDACTED: secrets file]';

const VALUE_REDACTION = '[REDACTED]';
const PRIVATE_KEY_REDACTION = '[REDACTED: private key]';

const SENSITIVE_JSON_KEY_PATTERN =
  /^(?:private[_-]?key|secret|api[_-]?key|password|client_secret|refresh_token|access_token|id_token|auth_provider_x509_cert_url)$/i;

const PEM_BLOCK_PATTERN =
  /-----BEGIN [^-]*(?:PRIVATE KEY|SECRET KEY|OPENSSH PRIVATE KEY)[\s\S]*?-----END [^-]*(?:PRIVATE KEY|SECRET KEY|OPENSSH PRIVATE KEY)-----/gi;

const PEM_SECRET_PATH_PATTERN = /\.(?:pem|key)$/i;




const URL_CREDENTIALS_PATTERN =
  /\b([a-z][a-z0-9+.-]*:\/\/[^\s:/@]+:)([^\s/@]+)(@)/gi;


export function redactConnectionStringCredentials(text: string): string {
  return text.replace(
    URL_CREDENTIALS_PATTERN,
    (_match, prefix: string, _password: string, at: string) =>
      `${prefix}${VALUE_REDACTION}${at}`,
  );
}

export function redactToolOutput(text: string): string {
  return redactConnectionStringCredentials(text).replace(PEM_BLOCK_PATTERN, PRIVATE_KEY_REDACTION);
}

const KNOWN_KEY_PATTERN =
  /\b(?:sk-[A-Za-z0-9_-]{20,}|github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}\b|AIza[0-9A-Za-z_-]{35})/g;
const BEARER_TOKEN_PATTERN = /\b(Bearer[ \t]+)([A-Za-z0-9._~+/-]{16,}=*)/gi;
const ENV_SECRET_ASSIGNMENT_PATTERN =
  /(?<![A-Za-z0-9_$.])([A-Z][A-Z0-9_]*(?:KEY|TOKEN|SECRET|PASSWORD|PASSWD|CREDENTIALS?)[A-Z0-9_]*=)(["']?)([^\s"']{8,})/g;

function looksLikeSecretValue(value: string): boolean {
  if (value.startsWith('[REDACTED') || /^[$<%]/.test(value) || /[()[\]{}]/.test(value)) return false;
  if (value === 'undefined' || /^[\d_.,:-]+$/.test(value)) return false;
  if (/^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+$/.test(value)) return false;
  return value.startsWith('eyJ') || !/^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)+$/.test(value);
}

export function replaceSecretValues(text: string, replace: (value: string) => string): string {
  return text
    .replace(URL_CREDENTIALS_PATTERN, (match, prefix: string, password: string, at: string) =>
      password.startsWith('[REDACTED') ? match : `${prefix}${replace(password)}${at}`,
    )
    .replace(KNOWN_KEY_PATTERN, (value) => replace(value))
    .replace(BEARER_TOKEN_PATTERN, (_match, prefix: string, value: string) => prefix + replace(value))
    .replace(ENV_SECRET_ASSIGNMENT_PATTERN, (match, prefix: string, quote: string, value: string) =>
      looksLikeSecretValue(value) ? `${prefix}${quote}${replace(value)}` : match,
    );
}

export function redactModelText(text: string): string {
  return replaceSecretValues(redactToolOutput(text), () => VALUE_REDACTION);
}

function isSensitiveJsonKey(key: string): boolean {
  return SENSITIVE_JSON_KEY_PATTERN.test(key);
}

function previewJsonValue(value: unknown): unknown {
  if (typeof value === 'string') {
    PEM_BLOCK_PATTERN.lastIndex = 0;
    if (PEM_BLOCK_PATTERN.test(value)) return PRIVATE_KEY_REDACTION;
    return value.length > 160 ? `${value.slice(0, 160)}…` : value;
  }
  if (Array.isArray(value)) {
    return value.map((entry) =>
      typeof entry === 'string' || typeof entry === 'number' || typeof entry === 'boolean'
        ? previewJsonValue(entry)
        : '[REDACTED: nested value]',
    );
  }
  if (value && typeof value === 'object') {
    return '[REDACTED: nested object]';
  }
  return value;
}

export function isCredentialJsonContent(content: string): boolean {
  const trimmed = content.trim();
  if (!trimmed.startsWith('{')) return false;
  try {
    const parsed = JSON.parse(trimmed);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
    const record = parsed as Record<string, unknown>;
    const type = String(record.type ?? '').toLowerCase();
    if (
      type === 'service_account' ||
      type === 'authorized_user' ||
      type === 'external_account'
    ) {
      return true;
    }
    return Object.keys(record).some((key) => isSensitiveJsonKey(key));
  } catch {
    return false;
  }
}

export function shouldUseSecretFilePreview(
  filePath: string,
  content: string,
): boolean {
  const normalized = String(filePath ?? '')
    .replace(/\\/g, '/')
    .trim();
  return (
    isSensitiveProjectPath(normalized) ||
    isSensitiveProjectPath(path.posix.basename(normalized)) ||
    isCredentialJsonContent(content)
  );
}

const DOTENV_BASENAME_PATTERN = /^\.env(?:\..+)?$/i;
const DOTENV_ASSIGNMENT_PATTERN =
  /^(\s*(?:export\s+)?[A-Za-z_][A-Za-z0-9_]*\s*=)(.*)$/;

export function isDotenvLikePath(value: unknown): boolean {
  const text = String(value ?? '').trim();
  if (!text) return false;
  const base = path.posix.basename(text.replace(/\\/g, '/'));
  return DOTENV_BASENAME_PATTERN.test(base);
}







export function looksLikeEditableDotenv(content: string): boolean {
  PEM_BLOCK_PATTERN.lastIndex = 0;
  if (PEM_BLOCK_PATTERN.test(content)) return false;
  if (content.trimStart().startsWith('{')) return false;
  let sawAssignment = false;
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) continue;
    if (!DOTENV_ASSIGNMENT_PATTERN.test(line)) return false;
    sawAssignment = true;
  }
  return sawAssignment;
}

export function buildSecretFilePreview(
  filePath: string,
  content: string,
): Record<string, unknown> {
  PEM_BLOCK_PATTERN.lastIndex = 0;
  if (
    !content.trimStart().startsWith('{') &&
    (PEM_BLOCK_PATTERN.test(content) || PEM_SECRET_PATH_PATTERN.test(filePath))
  ) {
    return {
      kind: 'pem',
      filePath,
      redacted: true,
      keys: ['private_key_block'],
      preview: { private_key_block: PRIVATE_KEY_REDACTION },
    };
  }
  try {
    const parsed = JSON.parse(content);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const record = parsed as Record<string, unknown>;
      const keys = Object.keys(record);
      const preview: Record<string, unknown> = {};
      for (const key of keys) {
        preview[key] = isSensitiveJsonKey(key)
          ? VALUE_REDACTION
          : previewJsonValue(record[key]);
      }
      return {
        kind: 'json-credentials',
        filePath,
        redacted: true,
        keys,
        preview,
      };
    }
  } catch {}
  return {
    kind: 'opaque-secret-file',
    filePath,
    redacted: true,
    output: SECRET_FILE_REDACTION,
  };
}

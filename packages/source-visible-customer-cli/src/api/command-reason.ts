import { authorizedJson, type AuthorizedServerConfig } from './http.js';

const COMMAND_REASON_TIMEOUT_MS = 8000;

export async function fetchCommandReason({
  config,
  command,
  request,
  note,
  fetchImpl = globalThis.fetch,
}: {
  config: AuthorizedServerConfig;
  command: string;
  request: string;
  note: string;
  fetchImpl?: typeof fetch;
}): Promise<string | null> {
  try {
    const data = await authorizedJson({
      config,
      path: '/v1/command-reason',
      method: 'POST',
      body: { command, request, note },
      fetchImpl,
      timeoutMs: COMMAND_REASON_TIMEOUT_MS,
    });
    const reason = typeof (data as { reason?: unknown })?.reason === 'string' ? (data as { reason: string }).reason.trim() : '';
    return reason || null;
  } catch {
    return null;
  }
}

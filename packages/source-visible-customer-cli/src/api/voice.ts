import {
  createTraceContext,
  failureCode,
  failureDetails,
  failureMessage,
  normalizeServerUrl,
  readJsonResponse,
  ServerApiError,
  type AuthorizedServerConfig,
} from './http.js';

const TRANSCRIBE_TIMEOUT_MS = 90_000;

export async function transcribeRecording({
  config,
  audio,
  hints = [],
  signal,
  fetchImpl = globalThis.fetch,
}: {
  config: AuthorizedServerConfig;
  audio: Uint8Array;
  hints?: string[];
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}): Promise<string> {
  const trace = createTraceContext();
  const timeout = AbortSignal.timeout(TRANSCRIBE_TIMEOUT_MS);
  const response = await fetchImpl(`${normalizeServerUrl(config.serverUrl)}/v1/voice/transcribe`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${config.token}`,
      ...trace.headers,
      'content-type': 'audio/wav',
      ...(hints.length ? { 'x-thegitai-voice-hints': encodeURIComponent(JSON.stringify(hints)) } : {}),
    },
    body: new Uint8Array(audio),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  const data = await readJsonResponse(response);
  if (!response.ok) {
    throw new ServerApiError(
      failureMessage(data, response.status),
      response.status,
      trace.traceId,
      failureCode(data),
      failureDetails(data),
    );
  }
  return typeof data?.text === 'string' ? data.text : '';
}

export interface VoiceStream {
  send(chunk: Uint8Array): void;
  close(): void;
}

export function openVoiceStream({
  config,
  onText,
  WebSocketImpl = globalThis.WebSocket,
}: {
  config: AuthorizedServerConfig;
  onText(text: string): void;
  WebSocketImpl?: typeof WebSocket;
}): VoiceStream | null {
  if (typeof WebSocketImpl !== 'function') return null;
  let socket: WebSocket;
  try {
    socket = new WebSocketImpl(`${normalizeServerUrl(config.serverUrl).replace(/^http/i, 'ws')}/v1/voice/stream`);
  } catch {
    return null;
  }
  socket.binaryType = 'arraybuffer';
  const queued: Uint8Array<ArrayBuffer>[] = [];
  let open = false;
  let ready = false;
  let closed = false;
  socket.addEventListener('open', () => {
    if (closed) {
      socket.close();
      return;
    }
    open = true;
    socket.send(JSON.stringify({ type: 'start', token: config.token }));
  });
  socket.addEventListener('message', (event) => {
    if (closed || typeof event.data !== 'string') return;
    let message: { type?: unknown; text?: unknown } | null = null;
    try {
      message = JSON.parse(event.data);
    } catch {
      return;
    }
    if (message?.type === 'ready' && !ready) {
      ready = true;
      for (const chunk of queued.splice(0)) socket.send(chunk);
    } else if (message?.type === 'text' && typeof message.text === 'string') {
      onText(message.text);
    }
  });
  socket.addEventListener('error', () => {
    closed = true;
  });
  socket.addEventListener('close', () => {
    closed = true;
  });
  return {
    send(chunk) {
      if (closed) return;
      const copy = new Uint8Array(chunk);
      if (ready) socket.send(copy);
      else queued.push(copy);
    },
    close() {
      if (closed) return;
      closed = true;
      if (open) {
        try {
          socket.send(JSON.stringify({ type: 'stop' }));
        } catch {
          return;
        }
      }
      socket.close();
    },
  };
}

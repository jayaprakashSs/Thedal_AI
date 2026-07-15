/**
 * api.ts — Client-side typed fetch utilities.
 *
 * Use `apiFetch<T>()` for JSON endpoints and `apiStream()` for streaming
 * AI responses. Both honour AbortController signals.
 */

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Typed JSON fetch helper. Throws `ApiError` on non-2xx responses.
 *
 * @example
 * const data = await apiFetch<{ threads: Thread[] }>('/api/ai/threads');
 */
export async function apiFetch<T>(
  url: string,
  init?: RequestInit
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const body = await response.json();
      message = body?.detail ?? body?.error ?? message;
    } catch {
      try {
        message = (await response.text()) || message;
      } catch {
        // keep default message
      }
    }
    throw new ApiError(response.status, message);
  }

  return response.json() as Promise<T>;
}

/**
 * Initiates a streaming fetch and calls `onChunk` for every decoded text chunk.
 * Returns an abort controller so callers can cancel the stream.
 *
 * @example
 * const { abort } = apiStream('/api/ai/chat', { method: 'POST', body: JSON.stringify(payload) }, (chunk) => {
 *   setStreamingContent(prev => prev + chunk);
 * });
 */
export function apiStream(
  url: string,
  init: RequestInit,
  onChunk: (chunk: string) => void,
  onDone?: () => void,
  onError?: (error: Error) => void
): { abort: () => void } {
  const controller = new AbortController();

  (async () => {
    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...(init?.headers ?? {}),
        },
      });

      if (!response.ok) {
        let message = `Stream failed with status ${response.status}`;
        try {
          const body = await response.json();
          message = body?.detail ?? body?.error ?? message;
        } catch { /* ignore */ }
        throw new ApiError(response.status, message);
      }

      if (!response.body) {
        throw new Error('Response body is null — streaming not supported.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      // Buffer incomplete lines across read() calls — SSE events can straddle chunks
      let lineBuffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        lineBuffer += decoder.decode(value, { stream: true });

        // Process all complete lines in the buffer
        const lines = lineBuffer.split('\n');
        // Keep the last (potentially incomplete) line in the buffer
        lineBuffer = lines.pop() ?? '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6).trim();
            if (data === '[DONE]') {
              // Signal done; drain remaining buffer
              lineBuffer = '';
              break;
            }
            try {
              const parsed = JSON.parse(data);
              if (parsed?.error) {
                throw new ApiError(response.status, parsed.error);
              }
              const token =
                parsed?.choices?.[0]?.delta?.content ??
                parsed?.token ??
                '';
              if (token) onChunk(token);
            } catch (err) {
              if (err instanceof ApiError) {
                throw err;
              }
              // Not JSON — treat as raw text chunk
              if (data) onChunk(data);
            }
          } else if (line && !line.startsWith(':')) {
            // Raw non-SSE chunk
            onChunk(line);
          }
        }
      }

      onDone?.();
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  })();

  return { abort: () => controller.abort() };
}

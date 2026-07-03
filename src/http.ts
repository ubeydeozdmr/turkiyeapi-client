import { TurkiyeAPIError } from './errors.js';
import { buildQuery, type QueryParams } from './query.js';

export interface RequestOptions {
  baseUrl: string;
  fetch: typeof fetch;
  headers: HeadersInit;
  timeout?: number;
  signal?: AbortSignal;
}

export async function request<T>(options: RequestOptions, path: string, query?: QueryParams): Promise<T> {
  const url = `${trimTrailingSlash(options.baseUrl)}${path}${buildQuery(query)}`;
  const { signal, cleanup } = createSignal(options.timeout, options.signal);

  try {
    const init: RequestInit = {
      method: 'GET',
      headers: options.headers,
    };

    if (signal !== undefined) {
      init.signal = signal;
    }

    const response = await options.fetch(url, init);

    const payload = await readPayload(response);

    if (!response.ok) {
      throw new TurkiyeAPIError(response, payload);
    }

    return payload as T;
  } finally {
    cleanup();
  }
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

function createSignal(
  timeout: number | undefined,
  upstream: AbortSignal | undefined,
): { signal?: AbortSignal; cleanup: () => void } {
  if (timeout === undefined && upstream === undefined) {
    return { cleanup: () => undefined };
  }

  const controller = new AbortController();
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const abort = () => {
    controller.abort(upstream?.reason);
  };

  if (upstream?.aborted) {
    abort();
  } else {
    upstream?.addEventListener('abort', abort, { once: true });
  }

  if (timeout !== undefined) {
    timeoutId = setTimeout(() => {
      controller.abort(new DOMException('The request timed out.', 'TimeoutError'));
    }, timeout);
  }

  return {
    signal: controller.signal,
    cleanup: () => {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
      }
      upstream?.removeEventListener('abort', abort);
    },
  };
}

async function readPayload(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return undefined;
  }

  const text = await response.text();
  if (!text) {
    return undefined;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

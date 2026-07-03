import type { ErrorResponse } from './types.js';

export class TurkiyeAPIError extends Error {
  override readonly name = 'TurkiyeAPIError';
  readonly status: number;
  readonly code: string;
  readonly response: Response;
  readonly payload: unknown;

  constructor(response: Response, payload: unknown) {
    const apiError = getAPIError(payload);
    super(apiError?.message ?? `TurkiyeAPI request failed with ${response.status}`);

    this.status = apiError?.status ?? response.status;
    this.code = apiError?.code ?? 'HTTP_ERROR';
    this.response = response;
    this.payload = payload;
  }
}

function getAPIError(payload: unknown): ErrorResponse['error'] | undefined {
  if (!payload || typeof payload !== 'object' || !('error' in payload)) {
    return undefined;
  }

  const error = (payload as { error?: unknown }).error;
  if (!error || typeof error !== 'object') {
    return undefined;
  }

  const { code, message, status } = error as {
    code?: unknown;
    message?: unknown;
    status?: unknown;
  };

  if (typeof code !== 'string' || typeof message !== 'string' || typeof status !== 'number') {
    return undefined;
  }

  return { code, message, status };
}

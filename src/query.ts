export type QueryPrimitive = string | number | boolean;

export type QueryValue = QueryPrimitive | readonly QueryPrimitive[] | null | undefined;

export type QueryParams = Record<string, QueryValue>;

export function buildQuery(params?: QueryParams): string {
  if (!params) {
    return '';
  }

  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) {
      continue;
    }

    const serialized = Array.isArray(value) ? value.map(String).join(',') : String(value);

    if (serialized.length > 0) {
      search.set(key, serialized);
    }
  }

  const query = search.toString();
  return query ? `?${query}` : '';
}

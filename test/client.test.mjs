import assert from 'node:assert/strict';
import { test } from 'node:test';

import { TurkiyeAPI, TurkiyeAPIError, createTurkiyeAPIClient } from '../dist/index.js';
import { buildQuery } from '../dist/query.js';

function jsonResponse(payload, init = {}) {
  return new Response(JSON.stringify(payload), {
    headers: { 'content-type': 'application/json' },
    ...init,
  });
}

function createFetchMock(response = jsonResponse({ data: [] })) {
  const calls = [];
  const fetchMock = async (url, init) => {
    calls.push({ url, init });
    return typeof response === 'function' ? response(url, init) : response.clone();
  };

  return { calls, fetchMock };
}

test('buildQuery serializes supported query values', () => {
  assert.equal(
    buildQuery({
      search: 'istanbul',
      limit: 10,
      isCoastal: true,
      fields: ['id', 'name'],
      empty: '',
      nil: null,
      missing: undefined,
    }),
    '?search=istanbul&limit=10&isCoastal=true&fields=id%2Cname',
  );
});

test('buildQuery returns an empty string for empty or skipped values', () => {
  assert.equal(buildQuery(), '');
  assert.equal(buildQuery({ empty: '', nil: null, missing: undefined }), '');
});

test('factory creates a TurkiyeAPI instance', () => {
  const { fetchMock } = createFetchMock();
  const client = createTurkiyeAPIClient({ fetch: fetchMock });

  assert.ok(client instanceof TurkiyeAPI);
});

test('requests use the configured base URL, headers, and query params', async () => {
  const payload = { data: [{ id: 34, name: 'Istanbul' }] };
  const { calls, fetchMock } = createFetchMock(jsonResponse(payload));
  const client = new TurkiyeAPI({
    baseUrl: 'https://example.test/',
    fetch: fetchMock,
    headers: { authorization: 'Bearer token' },
  });

  const result = await client.provinces.list({
    search: 'istanbul',
    limit: 1,
    fields: ['id', 'name'],
    isMetropolitan: true,
  });

  assert.deepEqual(result, payload);
  assert.equal(calls.length, 1);
  assert.equal(
    calls[0].url,
    'https://example.test/v2/provinces?search=istanbul&limit=1&fields=id%2Cname&isMetropolitan=true',
  );
  assert.equal(calls[0].init.method, 'GET');
  assert.deepEqual(calls[0].init.headers, { authorization: 'Bearer token' });
});

test('resource methods call the expected endpoints', async () => {
  const { calls, fetchMock } = createFetchMock(jsonResponse({ data: [] }));
  const client = new TurkiyeAPI({ baseUrl: 'https://example.test', fetch: fetchMock });

  await client.health();
  await client.meta();
  await client.openapi();
  await client.provinces.get(34, { include: ['districts'], fields: ['id', 'name'] });
  await client.provinces.districts(34, { limit: 20 });
  await client.provinces.municipalities(34);
  await client.provinces.neighborhoods(34, { postalCodeStatus: ['official', 'derived'] });
  await client.provinces.villages(34, { postalCodePrefix: '34' });
  await client.districts.list({ provinceId: 34 });
  await client.districts.get(1103);
  await client.districts.municipalities(1103);
  await client.districts.neighborhoods(1103);
  await client.districts.villages(1103);
  await client.municipalities.list({ type: 'district_center' });
  await client.municipalities.get(1);
  await client.municipalities.neighborhoods(1);
  await client.neighborhoods.list({ municipalityId: 1 });
  await client.neighborhoods.get(1);
  await client.villages.list({ districtId: 1103 });
  await client.villages.get(1);
  await client.datasets.latest('provinces.json');
  await client.datasets.version('2025', 'districts.json');

  assert.deepEqual(
    calls.map((call) => call.url),
    [
      'https://example.test/health',
      'https://example.test/v2/meta',
      'https://example.test/v2/openapi.json',
      'https://example.test/v2/provinces/34?include=districts&fields=id%2Cname',
      'https://example.test/v2/provinces/34/districts?limit=20',
      'https://example.test/v2/provinces/34/municipalities',
      'https://example.test/v2/provinces/34/neighborhoods?postalCodeStatus=official%2Cderived',
      'https://example.test/v2/provinces/34/villages?postalCodePrefix=34',
      'https://example.test/v2/districts?provinceId=34',
      'https://example.test/v2/districts/1103',
      'https://example.test/v2/districts/1103/municipalities',
      'https://example.test/v2/districts/1103/neighborhoods',
      'https://example.test/v2/districts/1103/villages',
      'https://example.test/v2/municipalities?type=district_center',
      'https://example.test/v2/municipalities/1',
      'https://example.test/v2/municipalities/1/neighborhoods',
      'https://example.test/v2/neighborhoods?municipalityId=1',
      'https://example.test/v2/neighborhoods/1',
      'https://example.test/v2/villages?districtId=1103',
      'https://example.test/v2/villages/1',
      'https://example.test/v2/datasets/provinces.json',
      'https://example.test/v2/datasets/2025/districts.json',
    ],
  );
});

test('non-2xx JSON error responses throw TurkiyeAPIError with API details', async () => {
  const response = jsonResponse(
    {
      error: {
        code: 'NOT_FOUND',
        message: 'Province not found',
        status: 404,
      },
    },
    { status: 404 },
  );
  const { fetchMock } = createFetchMock(response);
  const client = new TurkiyeAPI({ fetch: fetchMock });

  await assert.rejects(client.provinces.get(9999), (error) => {
    assert.ok(error instanceof TurkiyeAPIError);
    assert.equal(error.name, 'TurkiyeAPIError');
    assert.equal(error.status, 404);
    assert.equal(error.code, 'NOT_FOUND');
    assert.equal(error.message, 'Province not found');
    assert.deepEqual(error.payload, {
      error: {
        code: 'NOT_FOUND',
        message: 'Province not found',
        status: 404,
      },
    });
    return true;
  });
});

test('non-2xx responses without API error details use a fallback error', async () => {
  const { fetchMock } = createFetchMock(new Response('Server exploded', { status: 500 }));
  const client = new TurkiyeAPI({ fetch: fetchMock });

  await assert.rejects(client.meta(), (error) => {
    assert.ok(error instanceof TurkiyeAPIError);
    assert.equal(error.status, 500);
    assert.equal(error.code, 'HTTP_ERROR');
    assert.equal(error.message, 'TurkiyeAPI request failed with 500');
    assert.equal(error.payload, 'Server exploded');
    return true;
  });
});

test('empty successful responses resolve to undefined', async () => {
  const { fetchMock } = createFetchMock(new Response(null, { status: 204 }));
  const client = new TurkiyeAPI({ fetch: fetchMock });

  assert.equal(await client.health(), undefined);
});

test('constructor requires an available fetch implementation', () => {
  const originalFetch = globalThis.fetch;

  try {
    globalThis.fetch = undefined;

    assert.throws(
      () => new TurkiyeAPI(),
      /No fetch implementation is available\. Pass `fetch` in TurkiyeAPI options\./,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('requests pass an aborted upstream signal to fetch', async () => {
  const upstream = new AbortController();
  upstream.abort(new Error('cancelled'));

  const { calls, fetchMock } = createFetchMock(jsonResponse({ status: 'ok' }));
  const client = new TurkiyeAPI({ fetch: fetchMock, signal: upstream.signal });

  await client.health();

  assert.equal(calls.length, 1);
  assert.ok(calls[0].init.signal instanceof AbortSignal);
  assert.equal(calls[0].init.signal.aborted, true);
  assert.equal(calls[0].init.signal.reason, upstream.signal.reason);
});

test('request timeout aborts the fetch signal', async () => {
  const fetchMock = async (_url, init) => {
    await new Promise((resolve) => init.signal.addEventListener('abort', resolve, { once: true }));
    throw init.signal.reason;
  };
  const client = new TurkiyeAPI({ fetch: fetchMock, timeout: 1 });

  await assert.rejects(client.health(), (error) => {
    assert.equal(error.name, 'TimeoutError');
    assert.equal(error.message, 'The request timed out.');
    return true;
  });
});

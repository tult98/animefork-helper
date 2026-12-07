import { describe, expect, test, vi } from 'vitest';

import allowlist from '../../config/allowlist.json' with { type: 'json' };
import type { RequestOption } from '../shared/types';

import { createHttpProxy } from './http-proxy';
import { PolicyError, assertReferrers } from './policy';

const WEB = { url: 'https://animefork.com/watch/1' };
const UPSTREAM = 'https://animevietsub.bid/ajax/player#animevsub-vsub';

function answer(url: string, headers: Record<string, string> = {}) {
  const res = new Response('ok', { status: 200, headers });
  Object.defineProperty(res, 'url', { value: url });
  return res;
}

function proxy(origins?: string[]) {
  const fetch = vi.fn(async (input: RequestInfo | URL) =>
    answer(String(input).split('#')[0]!),
  );
  return {
    fetch,
    ...createHttpProxy({ fetch, ready: Promise.resolve(), origins }),
  };
}

const get = (
  url: string,
  extra: Partial<RequestOption> = {},
): RequestOption => ({
  url,
  method: 'get',
  ...extra,
});

describe('http proxy policy', () => {
  test('a request from a page outside the allowlist is refused', async () => {
    const store = proxy();
    for (const url of [
      'https://evil.example/',
      'http://animefork.com/',
      'https://animefork.com.evil.example/',
      'http://localhost:5180/',
      undefined,
    ])
      await expect(store.request(get(UPSTREAM), { url })).rejects.toThrow(
        'does not answer',
      );
    expect(store.fetch).not.toHaveBeenCalled();

    await expect(store.request(get(UPSTREAM), WEB)).resolves.toMatchObject({
      status: 200,
    });
    const dev = proxy([...allowlist.store, ...allowlist.dev]);
    await expect(
      dev.request(get(UPSTREAM), { url: 'http://localhost:5180/' }),
    ).resolves.toMatchObject({ status: 200 });
  });

  test('a request to a host that is not animevietsub is refused', async () => {
    const store = proxy();
    for (const url of [
      'https://example.com/',
      'https://animevietsub.evil.com/',
      'http://animevietsub.bid/',
      'https://notanimevietsub.bid/',
    ])
      await expect(store.request(get(url), WEB)).rejects.toThrow(
        'does not fetch',
      );
    await expect(
      store.request(get(UPSTREAM, { method: 'PUT' }), WEB),
    ).rejects.toThrow('does not send PUT');
    expect(store.fetch).not.toHaveBeenCalled();

    store.fetch.mockResolvedValueOnce(answer('https://example.com/'));
    await expect(store.request(get(UPSTREAM), WEB)).rejects.toThrow(
      'does not fetch https://example.com/',
    );
    await expect(
      store.request(get('https://www.animevietsub.best/#animevsub-vsub'), WEB),
    ).resolves.toMatchObject({ url: 'https://www.animevietsub.best/' });
  });

  test('the answer carries no set-cookie and c-cookie writes nothing', async () => {
    const store = proxy();
    await expect(
      store.request(
        get(UPSTREAM, { headers: { 'C-Cookie': 'session=1' } }),
        WEB,
      ),
    ).rejects.toThrow('does not write cookies');
    expect(store.fetch).not.toHaveBeenCalled();

    store.fetch.mockResolvedValueOnce(
      answer('https://animevietsub.bid/ajax/player', {
        'set-cookie': 'session=1; HttpOnly',
        'content-type': 'text/html',
      }),
    );
    const res = await store.request(
      { url: UPSTREAM, method: 'post', data: { id: '1' } },
      WEB,
    );
    expect(res.headers).toEqual({ 'content-type': 'text/html' });
    const [url, init] = store.fetch.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe(UPSTREAM);
    expect(init).toMatchObject({ method: 'POST', credentials: 'include' });
    expect((init.body as FormData).get('id')).toBe('1');
  });

  test('set:referrers takes only the upstream tag with an upstream value', () => {
    expect(
      assertReferrers({ '#animevsub-vsub': 'https://animevietsub.best/' }),
    ).toBe('https://animevietsub.best/');
    const rejected: Record<string, string>[] = [
      { '#vuighe': 'https://animevietsub.best/' },
      { '#animevsub-vsub': 'https://animevietsub.evil.com/' },
      {
        '#animevsub-vsub': 'https://animevietsub.best/',
        '#fb': 'https://www.facebook.com/',
      },
      {},
    ];
    for (const referrers of rejected)
      expect(() => assertReferrers(referrers)).toThrow(PolicyError);
  });
});

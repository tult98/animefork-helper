import { arrayBufferToBase64 } from '../shared/base64';
import type { RequestOption, RequestResponse } from '../shared/types';

import {
  assertRequest,
  assertSender,
  assertUpstream,
  withoutSetCookie,
} from './policy';

interface Sender {
  url?: string;
}

interface HttpProxyOptions {
  fetch: typeof fetch;
  /** Resolves once the header rules are installed. */
  ready: Promise<unknown>;
  origins?: readonly string[];
}

function toBody(data: RequestOption['data']) {
  if (data === undefined || typeof data === 'string') return data;
  const form = new FormData();
  Object.entries(data).forEach(([key, value]) =>
    form.append(key, String(value)),
  );
  return form;
}

export function createHttpProxy({ fetch, ready, origins }: HttpProxyOptions) {
  const aborts = new Map<string, () => void>();

  async function request(
    req: RequestOption,
    sender: Sender,
  ): Promise<RequestResponse> {
    assertSender(sender, origins);
    const method = assertRequest(req);

    const controller = new AbortController();
    const { signalId } = req;
    if (signalId === true) controller.abort();
    else if (signalId) aborts.set(signalId, () => controller.abort());

    try {
      await ready;
      // Cookies ride on the request so a Cloudflare clearance keeps working. None are read back.
      const res = await fetch(req.url, {
        method,
        headers: new Headers(req.headers),
        body: toBody(req.data),
        credentials: 'include',
        signal: controller.signal,
      });
      // A redirect that leaves the upstream site is not read back.
      assertUpstream(res.url);

      return {
        headers: withoutSetCookie(res.headers),
        data:
          req.responseType === 'arraybuffer'
            ? arrayBufferToBase64(await res.arrayBuffer())
            : await res.text(),
        url: res.url,
        status: res.status,
      };
    } finally {
      if (typeof signalId === 'string') aborts.delete(signalId);
    }
  }

  function abort({ signalId }: { signalId: string }, sender: Sender) {
    assertSender(sender, origins);
    aborts.get(signalId)?.();
  }

  return { request, abort };
}

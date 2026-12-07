import { browser } from 'wxt/browser';

import referrersDefault from '../../config/map-referer.json';
import { createHttpProxy } from '../background/http-proxy';
import {
  UPSTREAM_TAG,
  assertReferrers,
  assertSender,
} from '../background/policy';
import { installReferer } from '../background/rules/install-referrers';
import { onMessage } from '../shared/messages';

export default defineBackground(() => {
  const extensionHost = new URL(browser.runtime.getURL('/')).hostname;
  const ready = installReferer(referrersDefault[UPSTREAM_TAG], extensionHost);

  onMessage('set:referrers', async ({ data, sender }) => {
    assertSender(sender);
    const referer = assertReferrers(data);
    await ready;
    await installReferer(referer, extensionHost);
  });

  const proxy = createHttpProxy({
    fetch: (input, init) => fetch(input, init),
    ready,
  });
  onMessage('http:request', ({ data, sender }) => proxy.request(data, sender));
  onMessage('http:aborted', ({ data, sender }) => proxy.abort(data, sender));
});

import { version } from '../../package.json';
import { base64ToArrayBuffer } from '../shared/base64';
import { encodeDetail } from '../shared/detail';
import { isFirefox } from '../shared/env';
import { HOST_MATCHES } from '../hosts';
import { sendMessage } from '../shared/messages';
import type {
  DetailCustomEvent_sendToInject,
  RequestOption,
} from '../shared/types';

export default defineContentScript({
  matches: HOST_MATCHES,
  allFrames: true,
  runAt: 'document_start',
  main() {
    document.addEventListener('http:request', (async ({
      detail,
    }: CustomEvent<{
      id: string;
      req: RequestOption;
    }>) => {
      document.dispatchEvent(
        new CustomEvent<DetailCustomEvent_sendToInject>('http:response', {
          detail: encodeDetail(
            await sendMessage('http:request', detail.req)
              .then((res): DetailCustomEvent_sendToInject => {
                switch (detail.req.responseType) {
                  case 'arraybuffer':
                    res.data = isFirefox
                      ? (res.data as string)
                      : base64ToArrayBuffer(res.data as string);
                    break;
                  case 'json':
                    res.data = JSON.parse(res.data as string);
                    break;
                }

                return {
                  id: detail.id,
                  isBuffer:
                    isFirefox && detail.req.responseType === 'arraybuffer',
                  ok: true,
                  res,
                };
              })
              .catch((err) => {
                return {
                  id: detail.id,
                  ok: false,
                  res: err,
                };
              }),
          ),
        }),
      );
    }) as unknown as EventListenerOrEventListenerObject);
    document.addEventListener('http:aborted', (({
      detail: { signalId },
    }: CustomEvent<{ signalId: string }>) => {
      sendMessage('http:aborted', { signalId });
    }) as unknown as EventListenerOrEventListenerObject);
    document.addEventListener('set:referrers', (async ({
      detail,
    }: CustomEvent<{
      id: string;
      referrers: Record<string, string>;
    }>) => {
      // The client has no error channel here, so a refused call still answers rather than leave the page waiting.
      await sendMessage('set:referrers', detail.referrers).catch(
        () => undefined,
      );
      document.dispatchEvent(
        new CustomEvent('res:set:referrers', {
          detail: encodeDetail({
            id: detail.id,
          }),
        }),
      );
    }) as unknown as EventListenerOrEventListenerObject);

    document.documentElement.dataset.httpVersion = version;
    document.documentElement.dataset.httpAllow = JSON.stringify(true);
    document.documentElement.dataset.customReferer = JSON.stringify(true);
  },
});

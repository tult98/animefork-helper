import { INITIATOR_DOMAINS } from '../../hosts';
import { UPSTREAM_TAG } from '../policy';

export const BACKGROUND_RULE_ID = 1;
export const PAGE_RULE_ID = 2;
export const PLAYER_FRAME_RULE_ID = 3;

/** The background proxy's Referer, the page fetches by the player and hls.js, and the hidden player frame. */
export function createRules(
  referer: string,
  extensionHost: string,
  pageInitiators: string[] = INITIATOR_DOMAINS,
): chrome.declarativeNetRequest.Rule[] {
  return [
    {
      id: BACKGROUND_RULE_ID,
      priority: 1,
      action: {
        type: 'modifyHeaders',
        requestHeaders: [
          {
            header: 'Referer',
            operation: 'set',
            value: referer,
          },
        ],
      },
      condition: {
        urlFilter: `|https://*${UPSTREAM_TAG}|`,
        resourceTypes: ['xmlhttprequest'],
        // The background's own fetches: chrome-extension://<id> in Chrome, moz-extension://<uuid> in Firefox.
        initiatorDomains: [extensionHost],
      },
    },
    {
      id: PAGE_RULE_ID,
      priority: 1,
      action: {
        type: 'modifyHeaders',
        requestHeaders: [
          {
            header: 'Referer',
            operation: 'set',
            value: referer,
          },
          {
            header: 'Origin',
            operation: 'set',
            value: new URL(referer).origin,
          },
        ],
        responseHeaders: [
          {
            header: 'Access-Control-Allow-Origin',
            operation: 'set',
            value: '*',
          },
          {
            header: 'Access-Control-Allow-Methods',
            operation: 'set',
            value: 'PUT, GET, HEAD, POST, DELETE, OPTIONS',
          },
        ],
      },
      condition: {
        urlFilter: `|https://*${UPSTREAM_TAG}_extrao|`,
        resourceTypes: ['xmlhttprequest'],
        initiatorDomains: pageInitiators,
      },
    },
    {
      // The player host reads who frames its page from the Referer of the frame's navigation.
      id: PLAYER_FRAME_RULE_ID,
      priority: 1,
      action: {
        type: 'modifyHeaders',
        requestHeaders: [
          {
            header: 'Referer',
            operation: 'set',
            value: referer,
          },
        ],
      },
      condition: {
        urlFilter: '||googleapiscdn.com/player/',
        resourceTypes: ['sub_frame'],
        initiatorDomains: pageInitiators,
      },
    },
  ];
}

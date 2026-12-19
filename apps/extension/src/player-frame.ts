import { assertSender } from './background/policy';
import { ALLOWED_ORIGINS } from './hosts';

const ORIGIN_KEY = 'animefork-origin';
const RE_PLAYER_ID = /id\s*=\s*"([^"]+)"/;
const RE_AVS_TOKEN = /avsToken\s*=\s*"([^"]+)"/;
const RE_SEG_KEY = /^\/seg-key\/[A-Za-z0-9_-]{32,44}$/;

interface PlayerScript {
  src: string;
  textContent: string | null;
}

interface PageRequest {
  responseType: XMLHttpRequestResponseType;
  readonly status: number;
  readonly response: unknown;
  open(method: string, url: string): void;
  setRequestHeader(name: string, value: string): void;
  addEventListener(type: 'loadend', listener: () => void): void;
  send(): void;
}

interface PageMessage {
  source: unknown;
  origin: string;
  data: unknown;
}

export interface PlayerPage {
  location: { hash: string; origin: string };
  top: unknown;
  parent: {
    postMessage(
      message: unknown,
      targetOrigin: string,
      transfer?: Transferable[],
    ): void;
  };
  document: {
    scripts: ArrayLike<PlayerScript>;
    querySelectorAll(
      selectors: 'video',
    ): ArrayLike<{ muted: boolean; pause(): void }>;
  };
  XMLHttpRequest: new () => PageRequest;
  // Only newer avs-loader versions define it. Signs an opened key request and unwraps the key in its response.
  _avsKeyWrapArm?: (request: PageRequest, url: string) => boolean;
  // Set by avs-fingerprint. The page's own hls.js sends envHash with every request.
  _avsProbe?: { envHash?: string };
  addEventListener(
    type: 'message',
    listener: (event: PageMessage) => void,
  ): void;
}

export type HandOff = 'posted' | 'ignored' | 'incomplete';

function appOrigin(
  page: PlayerPage,
  origins: readonly string[],
): string | undefined {
  if (page.top === page) return undefined;
  const raw = new URLSearchParams(page.location.hash.slice(1)).get(ORIGIN_KEY);
  if (!raw) return undefined;
  try {
    assertSender({ url: raw }, origins);
    return new URL(raw).origin;
  } catch {
    return undefined;
  }
}

function pageString(page: PlayerPage, name: string): string | undefined {
  const value = (page as unknown as Record<string, unknown>)[name];
  return typeof value === 'string' && value ? value : undefined;
}

function readPlayer(page: PlayerPage) {
  const scripts = Array.from(page.document.scripts);
  const inline = scripts
    .filter((script) => !script.src)
    .map((script) => script.textContent ?? '')
    .join('\n');
  const loader = scripts.find((script) => script.src.includes('avs-loader'));
  return {
    id: RE_PLAYER_ID.exec(inline)?.[1],
    // The page rewrites avsToken's jti as it runs, and the rewritten token is the one that pairs with _avsPv.
    token: pageString(page, '_avsSk') ?? RE_AVS_TOKEN.exec(inline)?.[1],
    pv: pageString(page, '_avsPv'),
    loaderVersion: loader
      ? (new URL(loader.src).searchParams.get('v') ?? undefined)
      : undefined,
  };
}

/** Posts the player page's own playlist values to the Animefork page that framed it. */
export function handOffPlayer(
  page: PlayerPage,
  origins: readonly string[] = ALLOWED_ORIGINS,
): HandOff {
  const target = appOrigin(page, origins);
  if (!target) return 'ignored';
  const { id, token, pv, loaderVersion } = readPlayer(page);
  if (!id || !token || !pv) return 'incomplete';
  page.parent.postMessage(
    { type: 'animefork:player', id, token, pv, loaderVersion },
    target,
  );
  for (const video of Array.from(page.document.querySelectorAll('video'))) {
    video.muted = true;
    video.pause();
  }
  serveKeys(page, target);
  return 'posted';
}

function isPageKey(page: PlayerPage, raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  try {
    const url = new URL(raw);
    return url.origin === page.location.origin && RE_SEG_KEY.test(url.pathname);
  } catch {
    return false;
  }
}

// The host refuses a segment key to any request that does not look like the page's own, so the app's keys are loaded
// here, with what the page's hls.js adds to each: the X-Client-Env header and the signature from _avsKeyWrapArm.
function serveKeys(page: PlayerPage, target: string) {
  page.addEventListener('message', (event) => {
    if (event.source !== page.parent || event.origin !== target) return;
    const data = event.data as { type?: unknown; id?: unknown; url?: unknown };
    if (data?.type !== 'animefork:key' || typeof data.id !== 'number') return;
    if (!isPageKey(page, data.url)) return;
    const { id } = data;
    const request = new page.XMLHttpRequest();
    request.open('GET', data.url);
    request.responseType = 'arraybuffer';
    const envHash = page._avsProbe?.envHash;
    if (envHash) request.setRequestHeader('X-Client-Env', envHash);
    page._avsKeyWrapArm?.(request, data.url);
    request.addEventListener('loadend', () => {
      const { status, response } = request;
      if (status >= 200 && status < 300 && response instanceof ArrayBuffer) {
        page.parent.postMessage(
          { type: 'animefork:key', id, status, body: response },
          target,
          [response],
        );
      } else {
        page.parent.postMessage({ type: 'animefork:key', id, status }, target);
      }
    });
    request.send();
  });
}

import { ALLOWED_ORIGINS } from '../hosts';
import type { RequestOption } from '../shared/types';

export const UPSTREAM_TAG = '#animevsub-vsub';

// animevietsub.<tld> or a subdomain of it, with a one-label TLD: animevietsub.evil.com is someone else's host.
const UPSTREAM_HOST = /^(?:[a-z0-9-]+\.)*animevietsub\.[a-z0-9-]+$/;
const METHODS = new Set(['GET', 'POST']);

export class PolicyError extends Error {
  override name = 'PolicyError';
}

function parse(url: string | undefined): URL | undefined {
  if (!url) return undefined;
  try {
    return new URL(url);
  } catch {
    return undefined;
  }
}

/** Scheme and host must match an allowed origin. Any port matches, as in a match pattern. */
export function assertSender(
  sender: { url?: string },
  origins: readonly string[] = ALLOWED_ORIGINS,
): void {
  const page = parse(sender.url);
  const allowed =
    page &&
    origins.some((origin) => {
      const { protocol, hostname } = new URL(origin);
      return page.protocol === protocol && page.hostname === hostname;
    });
  if (!allowed)
    throw new PolicyError(
      `Animefork Helper does not answer ${page?.origin ?? 'this page'}.`,
    );
}

export function isUpstream(url: string): boolean {
  const target = parse(url);
  return (
    target !== undefined &&
    target.protocol === 'https:' &&
    UPSTREAM_HOST.test(target.hostname)
  );
}

export function assertUpstream(url: string): void {
  if (!isUpstream(url))
    throw new PolicyError(`Animefork Helper does not fetch ${url}.`);
}

/** Returns the upper-case method. */
export function assertRequest({ url, method, headers }: RequestOption): string {
  const upper = (method ?? 'GET').toUpperCase();
  if (!METHODS.has(upper))
    throw new PolicyError(`Animefork Helper does not send ${upper}.`);
  if (
    Object.keys(headers ?? {}).some((name) => name.toLowerCase() === 'c-cookie')
  )
    throw new PolicyError('Animefork Helper does not write cookies.');
  assertUpstream(url);
  return upper;
}

/** Returns the Referer to use for the upstream tag. */
export function assertReferrers(referrers: Record<string, string>): string {
  const entries = Object.entries(referrers ?? {});
  const [entry] = entries;
  if (entries.length !== 1 || entry?.[0] !== UPSTREAM_TAG)
    throw new PolicyError(
      `Animefork Helper only sets the Referer of ${UPSTREAM_TAG}.`,
    );
  assertUpstream(entry[1]);
  return entry[1];
}

export function withoutSetCookie(headers: Headers): Record<string, string> {
  const result: Record<string, string> = {};
  headers.forEach((value, name) => {
    if (name.toLowerCase() !== 'set-cookie') result[name] = value;
  });
  return result;
}

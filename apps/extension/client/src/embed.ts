/**
 * @deprecated Animefork Helper 1.1.0 removed the embed bridge. The names stay so a 1.0.x import still
 * resolves: the bridge functions throw, the protocol helpers keep their 1.0.x behaviour and reach no extension.
 */

export const EMBED_CHANNEL = '__animevsub_embed__' as const;
export const EMBED_VERSION = 1 as const;

const REMOVED = 'Animefork Helper 1.1.0 removed the embed bridge.';

/** @deprecated Always throws. */
export const createEmbedBridge: (...args: unknown[]) => never = () => {
  throw new Error(REMOVED);
};

/** @deprecated Always throws. */
export function installEmbedGlobal(): never {
  throw new Error(REMOVED);
}

/** @deprecated */
export function isEmbedMessage(
  data: unknown,
): data is { channel: typeof EMBED_CHANNEL; version: number } {
  return (
    typeof data === 'object' &&
    data !== null &&
    (data as { channel?: unknown }).channel === EMBED_CHANNEL &&
    (data as { version?: unknown }).version === EMBED_VERSION
  );
}

/** @deprecated */
export function serializeError(error: unknown): {
  name: string;
  message: string;
  stack?: string;
} {
  if (error instanceof Error)
    return { name: error.name, message: error.message, stack: error.stack };
  return { name: 'Error', message: String(error) };
}

/** @deprecated Matches any TLD and the old CDN hosts. The extension no longer uses it. */
export function isAnimevietsubHost(hostname: string) {
  return /^(?:[a-z0-9-]+\.)*(?:animevietsub|googleapiscdn|fbcdns)\.[a-z0-9.-]+$/i.test(
    hostname,
  );
}

/** @deprecated */
export function matchOrigin(origin: string, patterns: readonly string[]) {
  return patterns.some((pattern) => {
    if (pattern === '*') return true;
    if (pattern === origin) return true;
    if (!pattern.includes('*')) return false;

    const escaped = pattern
      .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
      .replace(/\*/g, '.*');

    return new RegExp(`^${escaped}$`).test(origin);
  });
}

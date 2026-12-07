import { dev, store } from '../config/allowlist.json';

// `wxt build --mode development` (the build:dev script) and `wxt` dev add the dev origins. The comparison is
// folded at build time, so the store bundle does not carry them.
export const ALLOWED_ORIGINS =
  import.meta.env.MODE === 'development' ? [...store, ...dev] : store;

/** Match patterns for the allowed origins. A pattern without a port matches every port. */
export const HOST_MATCHES = ALLOWED_ORIGINS.map((origin) => `${origin}/*`);

export const INITIATOR_DOMAINS = ALLOWED_ORIGINS.map(
  (origin) => new URL(origin).hostname,
);

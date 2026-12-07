# Extension Animefork Helper

[![GitHub license](https://img.shields.io/github/license/anime-vsub/extension-animevsub-helper)](https://github.com/anime-vsub/extension-animevsub-helper/blob/main/LICENSE)
![Release](https://img.shields.io/github/package-json/v/anime-vsub/extension-animevsub-helper?color=b)

Animefork Helper lets the Animefork web app (https://animefork.com) load pages and video from `animevietsub`, which blocks cross-origin requests. It answers no other site.

## Install

| <a href="./install-on-chrome.md"><img src="./logos/chrome.svg" width="42px" /><br /><span>Chrome</span></a> | <a href="https://microsoftedge.microsoft.com/addons/detail/endghpbficnpbadbdalhbpecpgdcojig"><img src="./logos/edge.svg" width="42px" /><br /><span>Edge</span></a> | <a href="https://addons.mozilla.org/vi/firefox/addon/animevsub-helper/"><img src="./logos/firefox.svg" width="42px" /><br /><span>Firefox</span></a> | <a href="https://addons.mozilla.org/vi/android/addon/animevsub-helper/"><img src="./logos/firefox.svg" width="42px" /><br /><span>Firefox Android</span></a> | <a href="./install-on-chrome.md"><img src="./logos/brave.svg" width="42px" /><br /><span>Brave</span></a> | <a href="./install-on-chrome.md"><img src="./logos/opera.svg" width="42px" /><br /><span>Opera</span></a> |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |

Install for

- [Desktop](./xtension-animevsub-helper/blob/main/install-on-chrome.md#desktop-install-extension-for-chromium-chrome-opera-brave-avas-) - Chrome, Edge, Vilvadi, Firefox...
- [Android](./install-on-chrome.md#mobile-install-extension-for-lemur-kiwi-flow-mises-yandex-optima-) - Lemur, Kiwi, Flow, Mies, Yandex, Optima...

### Why can't I see Chrome? Can i use this utility on Chrome (Chromium)?

- Yes, you can use this utility on Chrome. But I haven't uploaded it to Chrome Store so you need to [install this extension manually](./install-on-chrome.md)
- The main reason I don't upload this extension to `Chrome Store` is because Google charges `$5` when I want to sign up for an account to upload, and I don't want to
- If someone wants to upload this utility to the `Chrome Store` just do so you don't have to get permission from anyone. But then send a pull request that includes a link to the utility and your name to this repo to share it with everyone.

## What the extension does

- A content script on `https://animefork.com` relays `Http.get`, `Http.post` and `setReferrers` from the [client](./client) to the background.
- The background refuses a call unless the page is on the allowlist (`config/allowlist.json`), the target is `https://animevietsub.<tld>` or a subdomain of it, and the method is `GET` or `POST`. The request carries the browser's cookies for that site, and the answer carries no `set-cookie`. The checks live in `src/background/policy.ts`.
- Two header rules set `Referer` for the upstream site: `#animevsub-vsub` on the background's own fetches, and `#animevsub-vsub_extrao` (also `Origin` and CORS) on fetches by `https://animefork.com` pages.

1.1.0 removed the tabs API, the embed bridge, the page patch and cookie access. The client keeps their export names: `execTabs`, `createEmbedBridge` and `installEmbedGlobal` throw.

## Development

The extension is built with [WXT](https://wxt.dev) and is an Nx project in the pnpm
workspace. Both targets are Manifest V3 (Chrome and Firefox 128+). The npm client
(`client-ext-animevsub-helper`, in `client/`) is its own Nx project built with tsdown.
Run everything from the repo root:

```bash
pnpm install
pnpm nx build extension-animevsub-helper   # dist/chrome-mv3, dist/firefox-mv3 (store build)
pnpm nx build:dev extension-animevsub-helper   # dist/chrome-mv3-dev, dist/firefox-mv3-dev
pnpm nx build client-ext-animevsub-helper  # client/dist
pnpm nx test extension-animevsub-helper
```

Entrypoints live in `src/entrypoints/`, shared code in `src/shared/`, and the manifest
is generated from `wxt.config.ts`. The `prepare:types` target (`wxt prepare`) generates
`.wxt/` and runs before lint, typecheck and build.

The store build answers only `https://animefork.com`. The dev build also answers `http://localhost` on any port, so load `dist/chrome-mv3-dev` to run the web app locally. It is never published.

Try a build in a browser:

```bash
pnpm nx dev extension-animevsub-helper           # Chromium, rebuilds on change
pnpm nx dev:firefox extension-animevsub-helper   # Firefox
pnpm nx pack extension-animevsub-helper          # dist/*.zip for both browsers, crx in artifacts/
```

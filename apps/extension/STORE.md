# Publishing to the Chrome Web Store

## Build the package

1. Bump `version` in `package.json`. The store rejects a version it already has.
2. Run `pnpm nx build extension-animevsub-helper` and then `pnpm exec wxt zip` from this folder.
3. Upload `dist/extension-animevsub-helper-<version>-chrome.zip` in the developer dashboard.

The `release-extension.yml` workflow builds the same zip on a `v*` tag and attaches it to the public mirror release, so you can download it from there instead.

## Permission justifications

Paste these into the "Privacy practices" tab.

| Permission                | Justification                                                                                                                                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `declarativeNetRequest`   | Sets the `Referer` and `Origin` headers the anime site expects, on the extension's own requests and on video requests from `https://animefork.com`. Every rule names its initiator.                                 |
| Host permission `*://*/*` | The video segments come from hosts listed inside each encrypted playlist, which are not known in advance. The extension itself fetches only `https://animevietsub.<tld>`, and answers only `https://animefork.com`. |

## Single purpose

Lets the Animefork web app make cross-origin requests to anime streaming sites that block browser CORS.

## Review risks

- `*://*/*` triggers an in-depth review. Expect a longer wait. 1.1.0 drops the `cookies` and `storage` permissions and the `<all_urls>` content script, so it asks for no new permission and existing users are not prompted.
- Upload the store build (`dist/chrome-mv3`). The dev build (`dist/chrome-mv3-dev`) answers `http://localhost` and is never uploaded.
- The extension collects no user data. State that in the data-usage form.
- Link a privacy policy URL. The store requires one for any extension with host permissions.

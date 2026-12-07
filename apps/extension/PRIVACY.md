# Privacy policy for Animefork Helper

Last updated: 20 November 2026.

Animefork Helper is a browser extension that lets the Animefork web app (https://animefork.com) make requests to anime streaming sites that block normal browser requests.

## What we collect

Nothing. The extension has no server of its own, no analytics, no advertising and no crash reporting. The developer receives no data from it.

## What the extension handles on your device

- **Requests Animefork asks for.** When the Animefork web app asks for a page of the anime site (`animevietsub`), the extension fetches it and hands the answer back to the web app. It fetches nothing for any other site, and answers no other site.
- **Cookies of that site.** Your browser sends its own cookies for the anime site with the request, as on a normal visit. The extension cannot read, write or return cookies.
- **Request headers.** The extension sets the `Referer` and `Origin` headers that the anime site and its video hosts expect, only on requests from the extension itself and from Animefork.

The extension runs a script only on https://animefork.com. It runs nothing on other pages.

## Sharing

We do not sell, share or transfer any data, because we do not have any.

The sites you ask Animefork to load receive the requests you make, as they would if you visited them yourself. Their own privacy policies apply to those requests.

## Permissions

| Permission                      | Why                                                                                  |
| ------------------------------- | ------------------------------------------------------------------------------------ |
| `declarativeNetRequest`         | Set `Referer` and `Origin` on the anime site's and its video hosts' requests.        |
| Access to all sites (`*://*/*`) | The video hosts are named inside each video's playlist and are not known in advance. |

## Changes

If this policy changes, the new version replaces this file in the extension's source repository.

## Contact

Open an issue at https://github.com/tult98/animefork-helper/issues.

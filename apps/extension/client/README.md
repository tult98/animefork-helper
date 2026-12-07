# client-ext-animevsub-helper

This package is a client that includes connections to the AnimeVsub Helper utility"

## Install

```bash
bun add client-ext-animevsub-helper
```

## Usage

```ts
import { Http } from 'client-ext-animevsub-helper';
```

`Http` and `setReferrers` work on `https://animefork.com` and only for `https://animevietsub.<tld>`. Since 1.1.0 `execTabs`, `createEmbedBridge` and `installEmbedGlobal` throw, and `tabsApi` is `false`.

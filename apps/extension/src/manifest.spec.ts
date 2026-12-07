// Compares the manifests WXT generated (`nx build` and `nx build:dev`, which `nx test` depends on) with the
// reviewed fixtures. A manifest change shows up as a fixture diff in the PR.
import { existsSync, readFileSync } from 'node:fs';

import { describe, expect, test } from 'vitest';

import allowlist from '../config/allowlist.json' with { type: 'json' };
import chromeFixture from '../fixtures/manifest.chrome-mv3.json' with { type: 'json' };
import firefoxFixture from '../fixtures/manifest.firefox-mv3.json' with { type: 'json' };
import pkg from '../package.json' with { type: 'json' };

import { createRules } from './background/rules/create-rule';

const dist = (path: string) => new URL(`../dist/${path}`, import.meta.url);
const built = (target: string) =>
  JSON.parse(readFileSync(dist(`${target}/manifest.json`), 'utf8'));

const relayOf = (manifest: typeof chromeFixture | typeof firefoxFixture) =>
  manifest.content_scripts.find((script) =>
    script.js.includes('content-scripts/relay.js'),
  );

describe('manifest', () => {
  test.each([
    ['chrome-mv3', chromeFixture],
    ['firefox-mv3', firefoxFixture],
  ])('%s build equals its fixture', (target, fixture) => {
    expect(built(target)).toEqual(fixture);
  });

  test('chrome and firefox differ only in background and gecko keys', () => {
    const omit = (manifest: object, keys: string[]) =>
      Object.fromEntries(
        Object.entries(manifest).filter(([key]) => !keys.includes(key)),
      );
    expect(
      omit(firefoxFixture, ['background', 'browser_specific_settings']),
    ).toEqual(omit(chromeFixture, ['background']));
    expect(chromeFixture.background).toEqual({
      service_worker: 'background.js',
    });
    expect(firefoxFixture.background).toEqual({ scripts: ['background.js'] });
    expect(firefoxFixture.browser_specific_settings.gecko).toEqual({
      id: '{26005fb7-3d84-4144-a688-a058944123b3}',
      strict_min_version: '128.0',
    });
  });

  test('version comes from package.json and relay matches the store allowlist', () => {
    expect(chromeFixture.version).toBe(pkg.version);
    expect(relayOf(chromeFixture)?.matches).toEqual(
      allowlist.store.map((origin) => `${origin}/*`),
    );
  });

  test('every rule names an initiator, and the store manifest has no localhost, cookies or all_urls', () => {
    for (const rule of createRules('https://animevietsub.bid/', 'ext'))
      expect(rule.condition.initiatorDomains?.length).toBeGreaterThan(0);

    for (const fixture of [chromeFixture, firefoxFixture]) {
      const text = JSON.stringify(fixture);
      expect(text).not.toContain('localhost');
      expect(text).not.toContain('<all_urls>');
      expect(fixture.permissions).toEqual(['declarativeNetRequest']);
      expect(fixture).not.toHaveProperty('web_accessible_resources');
      expect(fixture.content_scripts).toHaveLength(2);
    }
  });

  test.each([
    ['chrome-mv3', chromeFixture],
    ['firefox-mv3', firefoxFixture],
  ])(
    'the %s dev manifest matches localhost and the store manifest does not',
    (target, fixture) => {
      const devBuild = built(`${target}-dev`);
      expect(relayOf(devBuild)?.matches).toEqual([
        'http://localhost/*',
        'https://animefork.com/*',
      ]);
      expect({
        ...devBuild,
        content_scripts: [{ ...relayOf(devBuild), matches: [] }],
      }).toEqual({
        ...fixture,
        content_scripts: [{ ...relayOf(fixture), matches: [] }],
      });
    },
  );

  test('the legacy capabilities are absent from the store bundle', () => {
    for (const target of ['chrome-mv3', 'firefox-mv3']) {
      const background = readFileSync(dist(`${target}/background.js`), 'utf8');
      expect(background).not.toMatch(/localhost|\.cookies\b|\.storage\b/);
      for (const file of [
        'embed.js',
        'page-patch.js',
        'content-scripts/inject.js',
      ])
        expect(existsSync(dist(`${target}/${file}`))).toBe(false);
    }
  });
});

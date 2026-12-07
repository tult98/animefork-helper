import { expect, test } from 'vitest';

import { createRules } from './create-rule';

test('rule set for the upstream referrer is frozen', () => {
  expect(
    createRules('https://animevietsub.bid/', 'extension-host'),
  ).toMatchSnapshot();
});

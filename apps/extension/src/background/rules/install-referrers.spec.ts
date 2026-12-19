import { expect, test, vi } from 'vitest';

import { installReferer } from './install-referrers';

test('installing removes every rule 1.0.x left behind and adds the upstream rules', async () => {
  const updateDynamicRules = vi.fn(async () => undefined);
  vi.stubGlobal('chrome', {
    declarativeNetRequest: {
      getDynamicRules: async () =>
        [4, 57, 900_001, 900_002].map((id) => ({ id })),
      updateDynamicRules,
    },
  });

  await installReferer('https://animevietsub.best/', 'extension-host');

  expect(updateDynamicRules).toHaveBeenCalledOnce();
  const [{ removeRuleIds, addRules }] = updateDynamicRules.mock
    .calls[0] as unknown as [
    { removeRuleIds: number[]; addRules: { id: number }[] },
  ];
  expect(removeRuleIds.sort((a, b) => a - b)).toEqual([
    1, 2, 3, 4, 57, 900_001, 900_002,
  ]);
  expect(addRules.map((rule) => rule.id)).toEqual([1, 2, 3]);
  vi.unstubAllGlobals();
});

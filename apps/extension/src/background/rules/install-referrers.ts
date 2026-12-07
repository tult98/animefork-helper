import { BACKGROUND_RULE_ID, PAGE_RULE_ID, createRules } from './create-rule';

let queue: Promise<unknown> = Promise.resolve();

/**
 * Makes the dynamic rule set exactly the two upstream rules. Removing every installed rule also clears what
 * 1.0.x left behind: its per-tag clones and the embed rules 900001 and 900002. Installs run one at a time, so
 * two of them never read the same rule list and then both add the same ids.
 */
export function installReferer(referer: string, extensionHost: string) {
  const run = async () => {
    const installed = await chrome.declarativeNetRequest.getDynamicRules();
    const removeRuleIds = new Set([
      ...installed.map((rule) => rule.id),
      BACKGROUND_RULE_ID,
      PAGE_RULE_ID,
    ]);
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: [...removeRuleIds],
      addRules: createRules(referer, extensionHost),
    });
  };
  const result = queue.then(run, run);
  queue = result.catch(() => undefined);
  return result;
}

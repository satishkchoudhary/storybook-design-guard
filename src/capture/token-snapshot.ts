import type { Page } from "playwright";
import type { DesignGuardConfig, TokenSnapshot } from "../types.js";

export async function extractTokenSnapshot(
  page: Page,
  environment: string,
  config: DesignGuardConfig
): Promise<TokenSnapshot> {
  if (!config.tokens.enabled || !config.tokens.cssCustomProperties) {
    return {
      environment,
      values: {}
    };
  }

  const values = await page.evaluate(() => {
    const computed = window.getComputedStyle(document.documentElement);
    const tokens: Record<string, string> = {};

    for (let index = 0; index < computed.length; index += 1) {
      const property = computed.item(index);

      if (property.startsWith("--")) {
        tokens[property] = computed.getPropertyValue(property).trim();
      }
    }

    return tokens;
  });

  return {
    environment,
    values
  };
}

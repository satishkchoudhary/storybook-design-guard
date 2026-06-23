import { dirname, join } from "node:path";
import type { Browser, Page } from "playwright";
import type {
  ComponentStateConfig,
  DesignGuardConfig,
  StoryVariantSnapshot,
  StorybookStory,
  ViewportConfig
} from "../types.js";
import { runAccessibilityScan } from "../accessibility/axe.js";
import { mergeFileTokens } from "../compare/tokens.js";
import { ensureDir, slugify } from "../utils/files.js";
import { extractCssSnapshot } from "./css-snapshot.js";
import { extractTokenSnapshot } from "./token-snapshot.js";
import { storyIframeUrl } from "../storybook/urls.js";

const defaultInteractiveSelector =
  "button, a, input, select, textarea, [role='button'], [role='link'], [tabindex]:not([tabindex='-1'])";

export interface CaptureStoryVariantInput {
  browser: Browser;
  environment: string;
  environmentUrl: string;
  story: StorybookStory;
  viewport: ViewportConfig;
  state: ComponentStateConfig;
  outputDir: string;
  config: DesignGuardConfig;
}

export async function captureStoryVariant(input: CaptureStoryVariantInput): Promise<StoryVariantSnapshot> {
  const { browser, environment, environmentUrl, story, viewport, state, outputDir, config } = input;
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: viewport.deviceScaleFactor ?? 1,
    reducedMotion: "reduce"
  });
  const page = await context.newPage();

  try {
    preparePage(page, config);
    await navigateToStory(page, environmentUrl, story.id, state, config);
    await disableAnimations(page);
    await maskIgnoredSelectors(page, config.ignore.selectors);
    await applyState(page, state);

    const screenshotPath = join(
      outputDir,
      "images",
      environment,
      slugify(viewport.name),
      slugify(state.name),
      `${slugify(story.id)}.png`
    );

    await ensureDir(dirname(screenshotPath));
    await page.screenshot({
      path: screenshotPath,
      fullPage: config.comparison.captureFullPage,
      animations: "disabled",
      caret: "hide"
    });

    const css = await extractCssSnapshot(page, story.id, environment, config);
    const tokens = await mergeFileTokens(await extractTokenSnapshot(page, environment, config), config);
    const accessibility = await runAccessibilityScan(page);

    return {
      environment,
      story,
      viewport,
      state,
      screenshotPath,
      css,
      tokens,
      accessibility
    };
  } finally {
    await page.mouse.up().catch(() => undefined);
    await context.close();
  }
}

function preparePage(page: Page, config: DesignGuardConfig): void {
  page.setDefaultTimeout(config.comparison.navigationTimeoutMs);
  page.setDefaultNavigationTimeout(config.comparison.navigationTimeoutMs);
}

async function disableAnimations(page: Page): Promise<void> {
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation-delay: 0s !important;
        animation-duration: 0s !important;
        transition-delay: 0s !important;
        transition-duration: 0s !important;
        caret-color: transparent !important;
      }
    `
  }).catch(() => undefined);
}

async function navigateToStory(
  page: Page,
  environmentUrl: string,
  storyId: string,
  state: ComponentStateConfig,
  config: DesignGuardConfig
): Promise<void> {
  const url = storyIframeUrl(environmentUrl, storyId, state);

  await page.goto(url, {
    waitUntil: "domcontentloaded",
    timeout: config.comparison.navigationTimeoutMs
  });

  await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => undefined);

  if (config.comparison.waitForTimeoutMs > 0) {
    await page.waitForTimeout(config.comparison.waitForTimeoutMs);
  }
}

async function maskIgnoredSelectors(page: Page, selectors: string[]): Promise<void> {
  for (const selector of selectors) {
    await page
      .locator(selector)
      .evaluateAll((elements) => {
        for (const element of elements) {
          const htmlElement = element as HTMLElement;
          htmlElement.style.visibility = "hidden";
        }
      })
      .catch(() => undefined);
  }
}

async function applyState(page: Page, state: ComponentStateConfig): Promise<void> {
  const selector = state.selector ?? defaultInteractiveSelector;
  const fallbackAction = state.name === "default" ? "none" : "none";
  const action = state.action ?? fallbackAction;

  if (action === "none") {
    return;
  }

  const target = page.locator(selector).first();
  const count = await target.count().catch(() => 0);

  if (count === 0) {
    return;
  }

  if (action === "hover") {
    await target.hover({ trial: false }).catch(() => undefined);
    return;
  }

  if (action === "focus") {
    await target.focus().catch(() => undefined);
    return;
  }

  if (action === "click") {
    await target.click({ trial: false }).catch(() => undefined);
    return;
  }

  if (action === "active") {
    await target.hover({ trial: false }).catch(() => undefined);
    const box = await target.boundingBox().catch(() => null);

    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
    }
  }
}

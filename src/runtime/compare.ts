import { join } from "node:path";
import { chromium } from "playwright";
import { loadConfig } from "../config/load-config.js";
import { captureStoryVariant } from "../capture/story-capture.js";
import { compareAccessibility } from "../accessibility/axe.js";
import { compareCssSnapshots } from "../compare/css.js";
import { compareScreenshots } from "../compare/visual.js";
import { compareTokenSnapshots } from "../compare/tokens.js";
import { discoverStories, indexStoriesById } from "../storybook/discover.js";
import type {
  ComparisonReport,
  DesignGuardConfig,
  ReportFormat,
  Severity,
  StoryComparisonResult,
  StorybookStory
} from "../types.js";
import { ensureDir, slugify } from "../utils/files.js";
import { matchesAny } from "../utils/match.js";
import { isAtLeastSeverity, maxSeverity } from "../utils/severity.js";
import { writeReports } from "../reporters/write.js";

export interface RunComparisonOptions {
  configPath?: string;
  base: string;
  target: string;
  story?: string[];
  viewport?: string[];
  state?: string[];
  outputDir?: string;
  formats?: ReportFormat[];
  update?: (message: string) => void;
}

export interface RunComparisonResult {
  config: DesignGuardConfig;
  report: ComparisonReport;
  outputs: Record<string, string>;
  failed: boolean;
}

export async function runComparison(options: RunComparisonOptions): Promise<RunComparisonResult> {
  const startedAt = new Date().toISOString();
  const config = await loadConfig(options.configPath);
  applyRuntimeOverrides(config, options);
  validateEnvironment(config, options.base);
  validateEnvironment(config, options.target);
  await ensureDir(config.reports.outputDir);

  options.update?.(`Discovering stories in ${options.base}`);
  const baseStories = await discoverStories(options.base, config.environments[options.base], config);
  options.update?.(`Discovering stories in ${options.target}`);
  const targetStories = await discoverStories(options.target, config.environments[options.target], config);

  const baseIndex = indexStoriesById(baseStories);
  const targetIndex = indexStoriesById(targetStories);
  const missingInTarget = baseStories.filter((story) => !targetIndex.has(story.id));
  const addedInTarget = targetStories.filter((story) => !baseIndex.has(story.id));
  const storiesToCompare = filterStories(
    baseStories.filter((story) => targetIndex.has(story.id)),
    options.story
  );
  const viewports = filterByName(config.viewports, options.viewport);
  const states = filterByName(config.states, options.state);
  const browser = await chromium.launch();
  const results: StoryComparisonResult[] = [];

  try {
    for (const story of storiesToCompare) {
      const targetStory = targetIndex.get(story.id);

      if (!targetStory) {
        continue;
      }

      for (const viewport of viewports) {
        for (const state of states) {
          options.update?.(`Comparing ${story.id} (${viewport.name}, ${state.name})`);

          const baseSnapshot = await captureStoryVariant({
            browser,
            environment: options.base,
            environmentUrl: config.environments[options.base],
            story,
            viewport,
            state,
            outputDir: config.reports.outputDir,
            config
          });
          const targetSnapshot = await captureStoryVariant({
            browser,
            environment: options.target,
            environmentUrl: config.environments[options.target],
            story: targetStory,
            viewport,
            state,
            outputDir: config.reports.outputDir,
            config
          });
          const diffImage = join(
            config.reports.outputDir,
            "images",
            "diff",
            slugify(viewport.name),
            slugify(state.name),
            `${slugify(story.id)}.png`
          );
          const visual = await compareScreenshots(
            baseSnapshot.screenshotPath,
            targetSnapshot.screenshotPath,
            diffImage,
            config
          );
          const css = compareCssSnapshots(baseSnapshot.css, targetSnapshot.css, config);
          const tokens = compareTokenSnapshots(baseSnapshot.tokens, targetSnapshot.tokens);
          const accessibility = compareAccessibility(baseSnapshot.accessibility, targetSnapshot.accessibility);
          const severity = maxSeverity([visual.severity, css.severity, tokens.severity, accessibility.severity]);

          results.push({
            story,
            viewport,
            state,
            visual,
            css,
            tokens,
            accessibility,
            severity
          });
        }
      }
    }
  } finally {
    await browser.close();
  }

  const summary = buildSummary({
    base: options.base,
    target: options.target,
    outputDir: config.reports.outputDir,
    startedAt,
    finishedAt: new Date().toISOString(),
    totalStories: storiesToCompare.length,
    results,
    missingInTarget
  });
  const report: ComparisonReport = {
    summary,
    results,
    missingInTarget,
    addedInTarget
  };
  const outputs = await writeReports(report, config);
  const failed = shouldFail(report, config);

  return {
    config,
    report,
    outputs,
    failed
  };
}

function applyRuntimeOverrides(config: DesignGuardConfig, options: RunComparisonOptions): void {
  if (options.outputDir) {
    config.reports.outputDir = options.outputDir;
  }

  if (options.formats && options.formats.length > 0) {
    config.reports.formats = options.formats;
  }
}

function validateEnvironment(config: DesignGuardConfig, environment: string): void {
  if (!config.environments[environment]) {
    const names = Object.keys(config.environments).sort().join(", ");
    throw new Error(`Unknown environment "${environment}". Available environments: ${names || "none"}`);
  }
}

function filterStories(stories: StorybookStory[], filters?: string[]): StorybookStory[] {
  if (!filters || filters.length === 0) {
    return stories;
  }

  return stories.filter((story) => {
    const searchable = [story.id, story.title, story.name].join(" ");
    return matchesAny(searchable, filters) || matchesAny(story.id, filters);
  });
}

function filterByName<T extends { name: string }>(items: T[], filters?: string[]): T[] {
  if (!filters || filters.length === 0) {
    return items;
  }

  return items.filter((item) => matchesAny(item.name, filters));
}

function buildSummary(input: {
  base: string;
  target: string;
  outputDir: string;
  startedAt: string;
  finishedAt: string;
  totalStories: number;
  results: StoryComparisonResult[];
  missingInTarget: StorybookStory[];
}): ComparisonReport["summary"] {
  const counts: Record<Severity, number> = {
    none: 0,
    minor: 0,
    major: 0,
    critical: input.missingInTarget.length
  };

  for (const result of input.results) {
    counts[result.severity] += 1;
  }

  return {
    base: input.base,
    target: input.target,
    totalStories: input.totalStories,
    comparedVariants: input.results.length,
    critical: counts.critical,
    major: counts.major,
    minor: counts.minor,
    none: counts.none,
    startedAt: input.startedAt,
    finishedAt: input.finishedAt,
    outputDir: input.outputDir
  };
}

function shouldFail(report: ComparisonReport, config: DesignGuardConfig): boolean {
  if (report.missingInTarget.length > 0) {
    return true;
  }

  return report.results.some((result) => {
    return (
      isAtLeastSeverity(result.visual.severity, config.visualThreshold.failOn ?? "major") ||
      isAtLeastSeverity(result.css.severity, config.cssThreshold.failOn ?? "major") ||
      isAtLeastSeverity(result.tokens.severity, config.cssThreshold.failOn ?? "major") ||
      isAtLeastSeverity(result.accessibility.severity, config.accessibilityThreshold.failOn ?? "major")
    );
  });
}

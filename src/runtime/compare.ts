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
  RunPresetConfig,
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
  run?: string;
  base?: string;
  target?: string;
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
  const plan = resolveComparisonPlan(config, options);
  applyRuntimeOverrides(config, plan);
  validateEnvironment(config, plan.base);
  validateEnvironment(config, plan.target);
  await ensureDir(config.reports.outputDir);

  options.update?.(`Discovering stories in ${plan.base}`);
  const baseStories = await discoverStories(plan.base, config.environments[plan.base], config);
  options.update?.(`Discovering stories in ${plan.target}`);
  const targetStories = await discoverStories(plan.target, config.environments[plan.target], config);

  const baseIndex = indexStoriesById(baseStories);
  const targetIndex = indexStoriesById(targetStories);
  const missingInTarget = baseStories.filter((story) => !targetIndex.has(story.id));
  const addedInTarget = targetStories.filter((story) => !baseIndex.has(story.id));
  const storiesToCompare = filterStories(baseStories.filter((story) => targetIndex.has(story.id)), plan.stories);
  const viewports = filterByName(config.viewports, plan.viewports);
  const states = filterByName(config.states, plan.states);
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
            environment: plan.base,
            environmentUrl: config.environments[plan.base],
            story,
            viewport,
            state,
            outputDir: config.reports.outputDir,
            config
          });
          const targetSnapshot = await captureStoryVariant({
            browser,
            environment: plan.target,
            environmentUrl: config.environments[plan.target],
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
    run: plan.run,
    base: plan.base,
    target: plan.target,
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

interface ComparisonPlan {
  run?: string;
  base: string;
  target: string;
  stories?: string[];
  viewports?: string[];
  states?: string[];
  outputDir?: string;
  formats?: ReportFormat[];
}

export function resolveComparisonPlan(
  config: DesignGuardConfig,
  options: RunComparisonOptions
): ComparisonPlan {
  const preset = resolveRunPreset(config, options.run);
  const base = options.base ?? preset.base;
  const target = options.target ?? preset.target;

  if (!base || !target) {
    throw new Error("Both --base and --target are required unless they are provided by --run.");
  }

  return {
    run: options.run,
    base,
    target,
    stories: combineFilters(preset.stories, options.story),
    viewports: combineFilters(preset.viewports, options.viewport),
    states: combineFilters(preset.states, options.state),
    outputDir: options.outputDir ?? preset.outputDir,
    formats: options.formats ?? preset.formats
  };
}

function resolveRunPreset(config: DesignGuardConfig, runName?: string): RunPresetConfig {
  if (!runName) {
    return {};
  }

  const preset = config.runs[runName];

  if (!preset) {
    const names = Object.keys(config.runs).sort().join(", ");
    throw new Error(`Unknown run preset "${runName}". Available runs: ${names || "none"}`);
  }

  return preset;
}

function combineFilters(presetFilters?: string[], cliFilters?: string[]): string[] | undefined {
  if (!presetFilters || presetFilters.length === 0) {
    return cliFilters;
  }

  if (!cliFilters || cliFilters.length === 0) {
    return presetFilters;
  }

  return [...presetFilters, "__AND__", ...cliFilters];
}

function applyRuntimeOverrides(config: DesignGuardConfig, options: ComparisonPlan): void {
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

  const grouped = splitFilterGroups(filters);

  return stories.filter((story) => {
    const searchable = [story.id, story.title, story.name].join(" ");
    return grouped.every((group) => matchesAny(searchable, group) || matchesAny(story.id, group));
  });
}

function filterByName<T extends { name: string }>(items: T[], filters?: string[]): T[] {
  if (!filters || filters.length === 0) {
    return items;
  }

  const grouped = splitFilterGroups(filters);

  return items.filter((item) => grouped.every((group) => matchesAny(item.name, group)));
}

function splitFilterGroups(filters: string[]): string[][] {
  return filters.reduce<string[][]>(
    (groups, filter) => {
      if (filter === "__AND__") {
        groups.push([]);
        return groups;
      }

      groups[groups.length - 1]?.push(filter);
      return groups;
    },
    [[]]
  );
}

function buildSummary(input: {
  run?: string;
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
    run: input.run,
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

import { z } from "zod";
import { defaultConfig } from "./defaults.js";

const severitySchema = z.enum(["none", "minor", "major", "critical"]);

const thresholdSchema = z.object({
  failOn: severitySchema.optional(),
  maxDiffPixelRatio: z.number().min(0).optional(),
  maxDiffPixels: z.number().int().min(0).optional(),
  maxChanges: z.number().int().min(0).optional(),
  maxViolations: z.number().int().min(0).optional()
});

const viewportSchema = z.object({
  name: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  deviceScaleFactor: z.number().positive().optional()
});

const stateSchema = z.object({
  name: z.string().min(1),
  action: z.enum(["none", "hover", "focus", "active", "click"]).optional(),
  selector: z.string().optional(),
  queryParams: z.record(z.union([z.string(), z.number(), z.boolean()])).optional(),
  globals: z.record(z.union([z.string(), z.number(), z.boolean()])).optional()
});

const reportFormatSchema = z.enum(["json", "markdown", "html", "junit"]);

const runPresetSchema = z.object({
  description: z.string().optional(),
  base: z.string().optional(),
  target: z.string().optional(),
  stories: z.array(z.string()).optional(),
  viewports: z.array(z.string()).optional(),
  states: z.array(z.string()).optional(),
  outputDir: z.string().optional(),
  formats: z.array(reportFormatSchema).optional()
});

export const configSchema = z.object({
  visualThreshold: thresholdSchema.default(defaultConfig.visualThreshold),
  cssThreshold: thresholdSchema.default(defaultConfig.cssThreshold),
  accessibilityThreshold: thresholdSchema.default(defaultConfig.accessibilityThreshold),
  environments: z.record(z.string().url()).default(defaultConfig.environments),
  viewports: z.array(viewportSchema).min(1).default(defaultConfig.viewports),
  states: z.array(stateSchema).min(1).default(defaultConfig.states),
  discovery: z
    .object({
      include: z.array(z.string()).default(defaultConfig.discovery.include),
      exclude: z.array(z.string()).default(defaultConfig.discovery.exclude),
      maxStories: z.number().int().positive().optional()
    })
    .default(defaultConfig.discovery),
  ignore: z
    .object({
      selectors: z.array(z.string()).default(defaultConfig.ignore.selectors),
      cssProperties: z.array(z.string()).default(defaultConfig.ignore.cssProperties),
      stories: z.array(z.string()).default(defaultConfig.ignore.stories)
    })
    .default(defaultConfig.ignore),
  comparison: z
    .object({
      rootSelector: z.string().default(defaultConfig.comparison.rootSelector),
      captureFullPage: z.boolean().default(defaultConfig.comparison.captureFullPage),
      waitForTimeoutMs: z.number().int().min(0).default(defaultConfig.comparison.waitForTimeoutMs),
      navigationTimeoutMs: z.number().int().positive().default(defaultConfig.comparison.navigationTimeoutMs),
      maxElementsPerStory: z.number().int().positive().default(defaultConfig.comparison.maxElementsPerStory),
      cssProperties: z.array(z.string()).min(1).default(defaultConfig.comparison.cssProperties)
    })
    .default(defaultConfig.comparison),
  tokens: z
    .object({
      enabled: z.boolean().default(defaultConfig.tokens.enabled),
      cssCustomProperties: z.boolean().default(defaultConfig.tokens.cssCustomProperties),
      files: z.record(z.string()).default(defaultConfig.tokens.files)
    })
    .default(defaultConfig.tokens),
  reports: z
    .object({
      outputDir: z.string().min(1).default(defaultConfig.reports.outputDir),
      formats: z.array(reportFormatSchema).min(1).default(defaultConfig.reports.formats)
    })
    .default(defaultConfig.reports),
  runs: z.record(runPresetSchema).default(defaultConfig.runs)
});

export type RawConfig = z.input<typeof configSchema>;

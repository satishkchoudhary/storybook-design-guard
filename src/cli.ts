#!/usr/bin/env node
import { Command } from "commander";
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { loadConfig } from "./config/load-config.js";
import { discoverStories } from "./storybook/discover.js";
import { runComparison } from "./runtime/compare.js";
import type { ReportFormat } from "./types.js";
import { writeJsonFile } from "./utils/files.js";

const program = new Command();

program
  .name("storybook-design-guard")
  .description("Compare Storybook components across environments for visual, CSS, token, and accessibility drift.")
  .version("0.1.0");

program
  .command("compare")
  .description("Compare stories between two configured Storybook environments.")
  .option("--base <name>", "Base environment name, such as prod")
  .option("--target <name>", "Target environment name, such as local")
  .option("--run <name>", "Named run preset from the config file")
  .option("-c, --config <path>", "Path to a YAML or JSON config file")
  .option("--story <pattern...>", "Story id, title, or wildcard pattern to compare")
  .option("--viewport <name...>", "Viewport name or wildcard pattern to compare")
  .option("--state <name...>", "State name or wildcard pattern to compare")
  .option("-o, --output <dir>", "Output directory for reports and screenshots")
  .option("--format <formats>", "Comma-separated report formats: html,json,markdown,junit")
  .option("--no-fail", "Always exit 0 even when thresholds are exceeded")
  .action(async (options) => {
    const formats = parseFormats(options.format);
    const result = await runComparison({
      configPath: options.config,
      run: options.run,
      base: options.base,
      target: options.target,
      story: options.story,
      viewport: options.viewport,
      state: options.state,
      outputDir: options.output,
      formats,
      update: (message) => process.stderr.write(`${message}\n`)
    });

    process.stdout.write(`Compared ${result.report.summary.comparedVariants} variants.\n`);
    process.stdout.write(`Report directory: ${result.config.reports.outputDir}\n`);

    for (const [format, file] of Object.entries(result.outputs)) {
      process.stdout.write(`${format}: ${file}\n`);
    }

    if (result.failed && options.fail !== false) {
      process.exitCode = 1;
    }
  });

program
  .command("discover")
  .description("Discover and print stories for one configured environment.")
  .requiredOption("--env <name>", "Environment name to discover")
  .option("-c, --config <path>", "Path to a YAML or JSON config file")
  .option("-o, --output <file>", "Optional JSON output file")
  .action(async (options) => {
    const config = await loadConfig(options.config);
    const environmentUrl = config.environments[options.env];

    if (!environmentUrl) {
      throw new Error(`Unknown environment "${options.env}".`);
    }

    const stories = await discoverStories(options.env, environmentUrl, config);

    if (options.output) {
      await writeJsonFile(resolve(options.output), stories);
      process.stdout.write(`Wrote ${stories.length} stories to ${options.output}\n`);
      return;
    }

    process.stdout.write(`${JSON.stringify(stories, null, 2)}\n`);
  });

program
  .command("init")
  .description("Create a starter design-guard.config.yaml file.")
  .option("-f, --force", "Overwrite an existing config file")
  .action(async (options) => {
    const path = resolve("design-guard.config.yaml");
    const content = starterConfig();

    if (!options.force) {
      const { existsSync } = await import("node:fs");

      if (existsSync(path)) {
        throw new Error(`Config already exists: ${path}. Use --force to overwrite.`);
      }
    }

    await writeFile(path, content, "utf8");
    process.stdout.write(`Created ${path}\n`);
  });

program.parseAsync().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});

function parseFormats(value?: string): ReportFormat[] | undefined {
  if (!value) {
    return undefined;
  }

  const formats = value.split(",").map((item) => item.trim()).filter(Boolean);
  const allowed = new Set(["json", "markdown", "html", "junit"]);

  for (const format of formats) {
    if (!allowed.has(format)) {
      throw new Error(`Unsupported report format: ${format}`);
    }
  }

  return formats as ReportFormat[];
}

function starterConfig(): string {
  return `environments:
  local: http://localhost:6006
  prod: https://storybook.example.com

viewports:
  - name: mobile
    width: 375
    height: 812
  - name: desktop
    width: 1280
    height: 900

states:
  - name: default
    action: none
  - name: hover
    action: hover
  - name: focus
    action: focus

visualThreshold:
  failOn: major
  maxDiffPixelRatio: 0.01
  maxDiffPixels: 100

cssThreshold:
  failOn: major
  maxChanges: 5

accessibilityThreshold:
  failOn: major
  maxViolations: 0

ignore:
  selectors:
    - .dynamic-date
    - .generated-id
  cssProperties:
    - animation
    - transition
  stories: []

reports:
  outputDir: reports/design-guard
  formats:
    - html
    - markdown
    - json
    - junit

runs:
  smoke:
    description: Fast pull request check for key stories.
    base: prod
    target: local
    stories:
      - button-*
      - input-*
    viewports:
      - desktop
    states:
      - default

  button-primary:
    description: One-story on-demand check.
    base: prod
    target: local
    stories:
      - button-primary
    viewports:
      - desktop
    states:
      - default
`;
}

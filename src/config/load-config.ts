import { existsSync } from "node:fs";
import { extname, resolve } from "node:path";
import yaml from "js-yaml";
import { defaultConfig } from "./defaults.js";
import { configSchema, type RawConfig } from "./schema.js";
import type { DesignGuardConfig } from "../types.js";
import { readTextFile } from "../utils/files.js";

const defaultConfigFiles = [
  "design-guard.config.yaml",
  "design-guard.config.yml",
  "design-guard.config.json",
  "storybook-design-guard.config.yaml",
  "storybook-design-guard.config.yml",
  "storybook-design-guard.config.json"
];

export async function loadConfig(configPath?: string): Promise<DesignGuardConfig> {
  const resolvedPath = resolveConfigPath(configPath);

  if (!resolvedPath) {
    return structuredClone(defaultConfig);
  }

  const text = await readTextFile(resolvedPath);
  const raw = parseConfigText(text, resolvedPath);
  const merged = mergeConfig(defaultConfig, raw);

  return configSchema.parse(merged);
}

export function resolveConfigPath(configPath?: string): string | undefined {
  if (configPath) {
    const resolved = resolve(configPath);

    if (!existsSync(resolved)) {
      throw new Error(`Config file not found: ${resolved}`);
    }

    return resolved;
  }

  for (const file of defaultConfigFiles) {
    const candidate = resolve(file);

    if (existsSync(candidate)) {
      return candidate;
    }
  }

  return undefined;
}

function parseConfigText(text: string, filePath: string): RawConfig {
  const extension = extname(filePath).toLowerCase();

  if (extension === ".json") {
    return JSON.parse(text) as RawConfig;
  }

  return yaml.load(text) as RawConfig;
}

function mergeConfig(base: DesignGuardConfig, overrides: RawConfig): RawConfig {
  return {
    ...base,
    ...overrides,
    visualThreshold: {
      ...base.visualThreshold,
      ...overrides.visualThreshold
    },
    cssThreshold: {
      ...base.cssThreshold,
      ...overrides.cssThreshold
    },
    accessibilityThreshold: {
      ...base.accessibilityThreshold,
      ...overrides.accessibilityThreshold
    },
    discovery: {
      ...base.discovery,
      ...overrides.discovery
    },
    ignore: {
      ...base.ignore,
      ...overrides.ignore
    },
    comparison: {
      ...base.comparison,
      ...overrides.comparison
    },
    tokens: {
      ...base.tokens,
      ...overrides.tokens
    },
    reports: {
      ...base.reports,
      ...overrides.reports
    },
    runs: {
      ...base.runs,
      ...overrides.runs
    }
  };
}

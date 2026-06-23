import { extname, resolve } from "node:path";
import yaml from "js-yaml";
import type { DesignGuardConfig, TokenComparisonResult, TokenDiff, TokenSnapshot } from "../types.js";
import { readTextFile } from "../utils/files.js";
import { severityFromChangeCount } from "../utils/severity.js";

export async function mergeFileTokens(
  snapshot: TokenSnapshot,
  config: DesignGuardConfig
): Promise<TokenSnapshot> {
  const filePath = config.tokens.files[snapshot.environment];

  if (!filePath) {
    return snapshot;
  }

  const fileTokens = await readTokenFile(filePath);

  return {
    ...snapshot,
    values: {
      ...fileTokens,
      ...snapshot.values
    }
  };
}

export function compareTokenSnapshots(base: TokenSnapshot, target: TokenSnapshot): TokenComparisonResult {
  const keys = new Set([...Object.keys(base.values), ...Object.keys(target.values)]);
  const changes: TokenDiff[] = [];

  for (const name of Array.from(keys).sort()) {
    const baseValue = base.values[name];
    const targetValue = target.values[name];

    if (baseValue !== targetValue) {
      changes.push({
        name,
        base: baseValue,
        target: targetValue
      });
    }
  }

  return {
    changes,
    severity: severityFromChangeCount(changes.length)
  };
}

async function readTokenFile(filePath: string): Promise<Record<string, string>> {
  const resolved = resolve(filePath);
  const text = await readTextFile(resolved);
  const extension = extname(filePath).toLowerCase();
  const parsed =
    extension === ".json" ? (JSON.parse(text) as unknown) : (yaml.load(text) as unknown);

  return flattenTokenObject(parsed);
}

function flattenTokenObject(value: unknown, prefix = ""): Record<string, string> {
  if (value === null || typeof value !== "object") {
    return prefix ? { [prefix]: String(value) } : {};
  }

  if (Array.isArray(value)) {
    return {
      [prefix]: value.map((item) => String(item)).join(", ")
    };
  }

  return Object.entries(value as Record<string, unknown>).reduce<Record<string, string>>(
    (accumulator, [key, child]) => {
      const nextPrefix = prefix ? `${prefix}.${key}` : key;
      return {
        ...accumulator,
        ...flattenTokenObject(child, nextPrefix)
      };
    },
    {}
  );
}

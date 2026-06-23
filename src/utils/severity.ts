import type { Severity } from "../types.js";

const severityRank: Record<Severity, number> = {
  none: 0,
  minor: 1,
  major: 2,
  critical: 3
};

export function maxSeverity(values: Severity[]): Severity {
  return values.reduce<Severity>((current, next) => {
    return severityRank[next] > severityRank[current] ? next : current;
  }, "none");
}

export function isAtLeastSeverity(value: Severity, threshold: Severity): boolean {
  return severityRank[value] >= severityRank[threshold];
}

export function severityFromVisualDiff(ratio: number, pixels: number): Severity {
  if (pixels === 0) {
    return "none";
  }

  if (ratio >= 0.05) {
    return "critical";
  }

  if (ratio >= 0.01) {
    return "major";
  }

  return "minor";
}

export function severityFromChangeCount(count: number): Severity {
  if (count === 0) {
    return "none";
  }

  if (count >= 20) {
    return "critical";
  }

  if (count >= 5) {
    return "major";
  }

  return "minor";
}

export function severityFromAxeImpact(impact?: string): Severity {
  if (impact === "critical" || impact === "serious") {
    return "critical";
  }

  if (impact === "moderate") {
    return "major";
  }

  if (impact === "minor") {
    return "minor";
  }

  return "minor";
}

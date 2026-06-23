import { AxeBuilder } from "@axe-core/playwright";
import type { Page } from "playwright";
import type { AccessibilityComparisonResult, AccessibilityViolation } from "../types.js";
import { maxSeverity, severityFromAxeImpact } from "../utils/severity.js";

export async function runAccessibilityScan(page: Page): Promise<AccessibilityViolation[]> {
  const results = await new AxeBuilder({ page }).analyze();

  return results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact ?? undefined,
    description: violation.description,
    help: violation.help,
    nodes: violation.nodes.length
  }));
}

export function compareAccessibility(
  baseViolations: AccessibilityViolation[],
  targetViolations: AccessibilityViolation[]
): AccessibilityComparisonResult {
  const baseKeys = new Set(baseViolations.map(violationKey));
  const newViolations = targetViolations.filter((violation) => !baseKeys.has(violationKey(violation)));
  const severity = maxSeverity(newViolations.map((violation) => severityFromAxeImpact(violation.impact)));

  return {
    baseViolations,
    targetViolations,
    newViolations,
    severity
  };
}

function violationKey(violation: AccessibilityViolation): string {
  return `${violation.id}:${violation.impact ?? "unknown"}`;
}

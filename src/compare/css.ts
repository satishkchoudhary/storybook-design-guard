import type {
  CssComparisonResult,
  CssElementDiff,
  CssElementSnapshot,
  CssSnapshot,
  DesignGuardConfig,
  Severity
} from "../types.js";
import { severityFromChangeCount } from "../utils/severity.js";

export function compareCssSnapshots(
  base: CssSnapshot,
  target: CssSnapshot,
  config: DesignGuardConfig
): CssComparisonResult {
  const ignored = new Set(config.ignore.cssProperties);
  const baseElements = new Map(base.elements.map((element) => [element.path, element]));
  const targetElements = new Map(target.elements.map((element) => [element.path, element]));
  const changedElements: CssElementDiff[] = [];
  const missingElements: string[] = [];
  const addedElements: string[] = [];

  for (const [path, baseElement] of baseElements.entries()) {
    const targetElement = targetElements.get(path);

    if (!targetElement) {
      missingElements.push(path);
      continue;
    }

    const diff = compareElement(baseElement, targetElement, ignored);

    if (diff.changes.length > 0) {
      changedElements.push(diff);
    }
  }

  for (const path of targetElements.keys()) {
    if (!baseElements.has(path)) {
      addedElements.push(path);
    }
  }

  const changeCount =
    changedElements.reduce((sum, element) => sum + element.changes.length, 0) +
    missingElements.length +
    addedElements.length;

  return {
    changedElements,
    missingElements,
    addedElements,
    changeCount,
    severity: classifyCssSeverity(changeCount, config)
  };
}

function compareElement(
  base: CssElementSnapshot,
  target: CssElementSnapshot,
  ignored: Set<string>
): CssElementDiff {
  const properties = new Set([...Object.keys(base.properties), ...Object.keys(target.properties)]);
  const changes = Array.from(properties)
    .filter((property) => !ignored.has(property))
    .flatMap((property) => {
      const baseValue = base.properties[property] ?? "";
      const targetValue = target.properties[property] ?? "";

      if (baseValue === targetValue) {
        return [];
      }

      return [
        {
          property,
          base: baseValue,
          target: targetValue
        }
      ];
    });

  return {
    path: base.path,
    label: base.label,
    changes
  };
}

function classifyCssSeverity(changeCount: number, config: DesignGuardConfig): Severity {
  const threshold = config.cssThreshold.maxChanges ?? 5;

  if (changeCount === 0) {
    return "none";
  }

  if (changeCount >= threshold * 4) {
    return "critical";
  }

  if (changeCount >= threshold) {
    return "major";
  }

  return severityFromChangeCount(changeCount);
}

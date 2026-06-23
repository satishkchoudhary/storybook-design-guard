import { join } from "node:path";
import type { ComparisonReport, StoryComparisonResult } from "../types.js";
import { writeTextFile } from "../utils/files.js";
import { escapeXml, formatPercent } from "./format.js";

export async function writeJunitReport(report: ComparisonReport, outputDir: string): Promise<string> {
  const path = join(outputDir, "junit.xml");
  const failures = report.results.filter((result) => result.severity === "major" || result.severity === "critical");
  const cases = report.results.map(testCaseXml).join("\n");
  const missingCases = report.missingInTarget.map((story) => {
    return [
      `  <testcase classname="storybook-design-guard.missing" name="${escapeXml(story.id)}">`,
      `    <failure message="Story missing in target">Story ${escapeXml(story.id)} exists in base but not target.</failure>`,
      "  </testcase>"
    ].join("\n");
  });

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<testsuite name="storybook-design-guard" tests="${report.results.length + report.missingInTarget.length}" failures="${failures.length + report.missingInTarget.length}">`,
    cases,
    ...missingCases,
    "</testsuite>"
  ].join("\n");

  await writeTextFile(path, `${xml}\n`);
  return path;
}

function testCaseXml(result: StoryComparisonResult): string {
  const name = `${result.story.id} / ${result.viewport.name} / ${result.state.name}`;
  const className = `storybook-design-guard.${result.story.title.replace(/[^a-z0-9]+/gi, ".")}`;

  if (result.severity === "none" || result.severity === "minor") {
    return `  <testcase classname="${escapeXml(className)}" name="${escapeXml(name)}" />`;
  }

  const message = `${result.severity}: visual=${formatPercent(result.visual.diffPixelRatio)}, css=${result.css.changeCount}, tokens=${result.tokens.changes.length}, a11y=${result.accessibility.newViolations.length}`;

  return [
    `  <testcase classname="${escapeXml(className)}" name="${escapeXml(name)}">`,
    `    <failure message="${escapeXml(message)}">${escapeXml(message)}</failure>`,
    "  </testcase>"
  ].join("\n");
}

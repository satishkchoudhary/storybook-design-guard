import { join } from "node:path";
import type { ComparisonReport } from "../types.js";
import { relativeAssetPath, writeTextFile } from "../utils/files.js";
import { formatPercent, severityLabel } from "./format.js";

export async function writeMarkdownReport(report: ComparisonReport, outputDir: string): Promise<string> {
  const path = join(outputDir, "report.md");
  const lines: string[] = [];

  lines.push("# Storybook Design Guard Report");
  lines.push("");
  lines.push(`Base: \`${report.summary.base}\``);
  lines.push(`Target: \`${report.summary.target}\``);
  if (report.summary.run) {
    lines.push(`Run: \`${report.summary.run}\``);
  }
  lines.push(`Compared variants: \`${report.summary.comparedVariants}\``);
  lines.push(`Finished: \`${report.summary.finishedAt}\``);
  lines.push("");
  lines.push("| Severity | Story | Viewport | State | Visual diff | CSS changes | Token changes | New a11y |");
  lines.push("| --- | --- | --- | --- | ---: | ---: | ---: | ---: |");

  for (const result of report.results) {
    const cells = [
        severityLabel(result.severity),
        `\`${result.story.id}\``,
        result.viewport.name,
        result.state.name,
        formatPercent(result.visual.diffPixelRatio),
        String(result.css.changeCount),
        String(result.tokens.changes.length),
        String(result.accessibility.newViolations.length)
      ];

    lines.push(`| ${cells.join(" | ")} |`);
  }

  if (report.missingInTarget.length > 0) {
    lines.push("");
    lines.push("## Missing in target");
    lines.push("");
    for (const story of report.missingInTarget) {
      lines.push(`- \`${story.id}\` (${story.title} / ${story.name})`);
    }
  }

  if (report.addedInTarget.length > 0) {
    lines.push("");
    lines.push("## Added in target");
    lines.push("");
    for (const story of report.addedInTarget) {
      lines.push(`- \`${story.id}\` (${story.title} / ${story.name})`);
    }
  }

  const notable = report.results.filter((result) => result.severity !== "none").slice(0, 20);

  if (notable.length > 0) {
    lines.push("");
    lines.push("## Notable diffs");
    lines.push("");

    for (const result of notable) {
      lines.push(`### ${result.story.id} - ${result.viewport.name} - ${result.state.name}`);
      lines.push("");
      lines.push(`Visual diff: ${formatPercent(result.visual.diffPixelRatio)} (${result.visual.diffPixels} pixels)`);
      lines.push(`Diff image: [open diff](${relativeAssetPath(path, result.visual.diffImage)})`);

      const firstCss = result.css.changedElements[0];

      if (firstCss) {
        lines.push("");
        lines.push("CSS changes:");
        for (const change of firstCss.changes.slice(0, 8)) {
          lines.push(`- \`${firstCss.label}\` \`${change.property}\`: \`${change.base}\` -> \`${change.target}\``);
        }
      }

      const firstToken = result.tokens.changes[0];

      if (firstToken) {
        lines.push("");
        lines.push("Token drift:");
        for (const token of result.tokens.changes.slice(0, 8)) {
          lines.push(`- \`${token.name}\`: \`${token.base ?? "missing"}\` -> \`${token.target ?? "missing"}\``);
        }
      }

      lines.push("");
    }
  }

  await writeTextFile(path, `${lines.join("\n")}\n`);
  return path;
}

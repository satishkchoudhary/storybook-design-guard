import type { ComparisonReport, DesignGuardConfig } from "../types.js";
import { ensureDir } from "../utils/files.js";
import { writeHtmlReport } from "./html.js";
import { writeJsonReport } from "./json.js";
import { writeJunitReport } from "./junit.js";
import { writeMarkdownReport } from "./markdown.js";

export async function writeReports(
  report: ComparisonReport,
  config: DesignGuardConfig
): Promise<Record<string, string>> {
  await ensureDir(config.reports.outputDir);
  const outputs: Record<string, string> = {};

  for (const format of config.reports.formats) {
    if (format === "json") {
      outputs.json = await writeJsonReport(report, config.reports.outputDir);
    }

    if (format === "markdown") {
      outputs.markdown = await writeMarkdownReport(report, config.reports.outputDir);
    }

    if (format === "html") {
      outputs.html = await writeHtmlReport(report, config.reports.outputDir);
    }

    if (format === "junit") {
      outputs.junit = await writeJunitReport(report, config.reports.outputDir);
    }
  }

  return outputs;
}

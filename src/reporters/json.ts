import { join } from "node:path";
import type { ComparisonReport } from "../types.js";
import { writeJsonFile } from "../utils/files.js";

export async function writeJsonReport(report: ComparisonReport, outputDir: string): Promise<string> {
  const path = join(outputDir, "report.json");
  await writeJsonFile(path, report);
  return path;
}

import { readFile } from "node:fs/promises";
import { dirname } from "node:path";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import sharp from "sharp";
import type { DesignGuardConfig, VisualComparisonResult } from "../types.js";
import { ensureDir } from "../utils/files.js";
import { severityFromVisualDiff } from "../utils/severity.js";

export async function compareScreenshots(
  baseImage: string,
  targetImage: string,
  diffImage: string,
  config: DesignGuardConfig
): Promise<VisualComparisonResult> {
  await ensureDir(dirname(diffImage));

  const basePng = PNG.sync.read(await readFile(baseImage));
  const targetPng = PNG.sync.read(await readFile(targetImage));
  const width = Math.max(basePng.width, targetPng.width);
  const height = Math.max(basePng.height, targetPng.height);

  if (basePng.width !== targetPng.width || basePng.height !== targetPng.height) {
    await sharp({
      create: {
        width,
        height,
        channels: 4,
        background: { r: 255, g: 0, b: 0, alpha: 0.32 }
      }
    })
      .png()
      .toFile(diffImage);

    return {
      baseImage,
      targetImage,
      diffImage,
      width,
      height,
      diffPixels: width * height,
      diffPixelRatio: 1,
      severity: "critical"
    };
  }

  const diff = new PNG({ width: basePng.width, height: basePng.height });
  const diffPixels = pixelmatch(basePng.data, targetPng.data, diff.data, basePng.width, basePng.height, {
    threshold: 0.12,
    includeAA: false
  });
  const diffPixelRatio = diffPixels / (basePng.width * basePng.height);

  await ensureDir(dirname(diffImage));
  await sharp(PNG.sync.write(diff)).png().toFile(diffImage);

  return {
    baseImage,
    targetImage,
    diffImage,
    width: basePng.width,
    height: basePng.height,
    diffPixels,
    diffPixelRatio,
    severity: classifyVisualDiff(diffPixelRatio, diffPixels, config)
  };
}

function classifyVisualDiff(
  diffPixelRatio: number,
  diffPixels: number,
  config: DesignGuardConfig
): VisualComparisonResult["severity"] {
  const maxPixels = config.visualThreshold.maxDiffPixels ?? 100;
  const maxRatio = config.visualThreshold.maxDiffPixelRatio ?? 0.01;

  if (diffPixels <= maxPixels && diffPixelRatio <= maxRatio) {
    return diffPixels === 0 ? "none" : "minor";
  }

  return severityFromVisualDiff(diffPixelRatio, diffPixels);
}

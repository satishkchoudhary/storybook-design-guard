import { join } from "node:path";
import type { ComparisonReport, StoryComparisonResult } from "../types.js";
import { relativeAssetPath, writeTextFile } from "../utils/files.js";
import { escapeHtml, formatPercent, severityLabel } from "./format.js";

export async function writeHtmlReport(report: ComparisonReport, outputDir: string): Promise<string> {
  const path = join(outputDir, "index.html");
  const rows = report.results.map((result) => resultRow(result, path)).join("\n");
  const missing = report.missingInTarget.map((story) => `<li><code>${escapeHtml(story.id)}</code></li>`).join("");
  const added = report.addedInTarget.map((story) => `<li><code>${escapeHtml(story.id)}</code></li>`).join("");

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Storybook Design Guard Report</title>
  <style>
    :root {
      color-scheme: light;
      --bg: #f7f8fa;
      --panel: #ffffff;
      --text: #1d2433;
      --muted: #5f6b7a;
      --line: #d8dee8;
      --none: #19784f;
      --minor: #8a6500;
      --major: #b44d12;
      --critical: #b42318;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      color: var(--text);
      background: var(--bg);
      letter-spacing: 0;
    }
    header {
      padding: 32px clamp(20px, 5vw, 56px) 24px;
      background: #ffffff;
      border-bottom: 1px solid var(--line);
    }
    h1 {
      margin: 0 0 10px;
      font-size: 28px;
      line-height: 1.2;
      letter-spacing: 0;
    }
    .summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 12px;
      margin-top: 22px;
      max-width: 980px;
    }
    .metric {
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 12px;
      background: var(--panel);
    }
    .metric strong {
      display: block;
      font-size: 22px;
      line-height: 1.1;
    }
    .metric span { color: var(--muted); font-size: 13px; }
    main { padding: 24px clamp(20px, 5vw, 56px) 56px; }
    .toolbar {
      display: flex;
      gap: 12px;
      align-items: center;
      margin-bottom: 18px;
    }
    input {
      width: min(520px, 100%);
      min-height: 42px;
      border: 1px solid var(--line);
      border-radius: 6px;
      padding: 0 12px;
      font: inherit;
      background: white;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 8px;
      overflow: hidden;
    }
    th, td {
      padding: 12px;
      border-bottom: 1px solid var(--line);
      text-align: left;
      vertical-align: top;
      font-size: 14px;
    }
    th {
      background: #eef1f5;
      color: #334155;
      font-size: 12px;
      text-transform: uppercase;
    }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    .pill {
      display: inline-flex;
      align-items: center;
      min-height: 24px;
      border-radius: 999px;
      padding: 0 9px;
      font-size: 12px;
      font-weight: 700;
      color: white;
      white-space: nowrap;
    }
    .severity-none { background: var(--none); }
    .severity-minor { background: var(--minor); }
    .severity-major { background: var(--major); }
    .severity-critical { background: var(--critical); }
    .images {
      display: grid;
      grid-template-columns: repeat(3, minmax(140px, 1fr));
      gap: 8px;
      min-width: 420px;
    }
    figure { margin: 0; }
    figcaption { color: var(--muted); font-size: 12px; margin-bottom: 4px; }
    img {
      width: 100%;
      max-height: 180px;
      object-fit: contain;
      background: #f1f3f6;
      border: 1px solid var(--line);
      border-radius: 6px;
    }
    details { margin-top: 8px; }
    summary { cursor: pointer; color: #164e63; }
    .drift-list { margin: 8px 0 0; padding-left: 18px; color: var(--muted); }
    .story-list {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 12px;
      margin-top: 24px;
    }
    .story-list section {
      border: 1px solid var(--line);
      border-radius: 8px;
      background: var(--panel);
      padding: 14px;
    }
    @media (max-width: 980px) {
      table, thead, tbody, tr, th, td { display: block; }
      thead { display: none; }
      tr { border-bottom: 1px solid var(--line); }
      td { border-bottom: 0; }
      td::before {
        content: attr(data-label);
        display: block;
        color: var(--muted);
        font-size: 12px;
        margin-bottom: 4px;
      }
      .images { grid-template-columns: 1fr; min-width: 0; }
    }
  </style>
</head>
<body>
  <header>
    <h1>Storybook Design Guard Report</h1>
    <div>Base <code>${escapeHtml(report.summary.base)}</code> compared with target <code>${escapeHtml(report.summary.target)}</code>${report.summary.run ? ` using run <code>${escapeHtml(report.summary.run)}</code>` : ""}</div>
    <div class="summary">
      <div class="metric"><strong>${report.summary.comparedVariants}</strong><span>Variants</span></div>
      <div class="metric"><strong>${report.summary.critical}</strong><span>Critical</span></div>
      <div class="metric"><strong>${report.summary.major}</strong><span>Major</span></div>
      <div class="metric"><strong>${report.summary.minor}</strong><span>Minor</span></div>
      <div class="metric"><strong>${report.summary.none}</strong><span>No drift</span></div>
    </div>
  </header>
  <main>
    <div class="toolbar">
      <input id="filter" type="search" placeholder="Filter by story, viewport, state, or severity" aria-label="Filter results">
    </div>
    <table>
      <thead>
        <tr>
          <th>Severity</th>
          <th>Story</th>
          <th>Variant</th>
          <th>Signals</th>
          <th>Images</th>
        </tr>
      </thead>
      <tbody id="results">
        ${rows}
      </tbody>
    </table>
    <div class="story-list">
      <section>
        <h2>Missing in target</h2>
        <ul>${missing || "<li>None</li>"}</ul>
      </section>
      <section>
        <h2>Added in target</h2>
        <ul>${added || "<li>None</li>"}</ul>
      </section>
    </div>
  </main>
  <script>
    const input = document.getElementById("filter");
    const rows = Array.from(document.querySelectorAll("#results tr"));
    input.addEventListener("input", () => {
      const query = input.value.trim().toLowerCase();
      for (const row of rows) {
        row.hidden = query.length > 0 && !row.textContent.toLowerCase().includes(query);
      }
    });
  </script>
</body>
</html>`;

  await writeTextFile(path, html);
  return path;
}

function resultRow(result: StoryComparisonResult, reportPath: string): string {
  const cssPreview = result.css.changedElements
    .slice(0, 3)
    .flatMap((element) =>
      element.changes.slice(0, 4).map((change) => {
        return `<li><code>${escapeHtml(change.property)}</code>: ${escapeHtml(change.base)} -> ${escapeHtml(change.target)}</li>`;
      })
    )
    .join("");
  const tokenPreview = result.tokens.changes
    .slice(0, 5)
    .map((token) => `<li><code>${escapeHtml(token.name)}</code>: ${escapeHtml(token.base ?? "missing")} -> ${escapeHtml(token.target ?? "missing")}</li>`)
    .join("");
  const a11yPreview = result.accessibility.newViolations
    .slice(0, 5)
    .map((violation) => `<li><code>${escapeHtml(violation.id)}</code>: ${escapeHtml(violation.help)}</li>`)
    .join("");

  return `<tr>
    <td data-label="Severity"><span class="pill severity-${result.severity}">${severityLabel(result.severity)}</span></td>
    <td data-label="Story"><code>${escapeHtml(result.story.id)}</code><br>${escapeHtml(result.story.title)} / ${escapeHtml(result.story.name)}</td>
    <td data-label="Variant">${escapeHtml(result.viewport.name)}<br>${escapeHtml(result.state.name)}</td>
    <td data-label="Signals">
      <div>Visual: ${formatPercent(result.visual.diffPixelRatio)} (${result.visual.diffPixels} pixels)</div>
      <div>CSS: ${result.css.changeCount} changes</div>
      <div>Tokens: ${result.tokens.changes.length} changes</div>
      <div>A11y: ${result.accessibility.newViolations.length} new</div>
      ${cssPreview ? `<details><summary>CSS drift</summary><ul class="drift-list">${cssPreview}</ul></details>` : ""}
      ${tokenPreview ? `<details><summary>Token drift</summary><ul class="drift-list">${tokenPreview}</ul></details>` : ""}
      ${a11yPreview ? `<details><summary>Accessibility</summary><ul class="drift-list">${a11yPreview}</ul></details>` : ""}
    </td>
    <td data-label="Images">
      <div class="images">
        ${imageFigure("Base", result.visual.baseImage, reportPath)}
        ${imageFigure("Target", result.visual.targetImage, reportPath)}
        ${imageFigure("Diff", result.visual.diffImage, reportPath)}
      </div>
    </td>
  </tr>`;
}

function imageFigure(label: string, imagePath: string, reportPath: string): string {
  const relativePath = relativeAssetPath(reportPath, imagePath);
  return `<figure><figcaption>${escapeHtml(label)}</figcaption><a href="${escapeHtml(relativePath)}"><img src="${escapeHtml(relativePath)}" alt="${escapeHtml(label)} screenshot"></a></figure>`;
}

# Architecture

Storybook Design Guard is organized as a CLI at the edge with small reusable engines underneath it.

## Flow

1. Load YAML or JSON configuration.
2. Discover stories from the base and target Storybook environments.
3. Build a complete comparison matrix from stories, viewports, and states.
4. Capture base and target screenshots with Playwright.
5. Extract computed CSS, CSS custom properties, and accessibility findings.
6. Compare visual pixels, CSS properties, token values, and new Axe violations.
7. Classify severity.
8. Generate HTML, Markdown, JSON, and JUnit reports.

## Modules

- `src/cli.ts`: command-line entry point.
- `src/config`: schema, defaults, and config loading.
- `src/storybook`: Storybook `index.json` and `stories.json` discovery.
- `src/capture`: Playwright navigation, screenshot capture, CSS snapshots, and token snapshots.
- `src/compare`: visual, CSS, and token comparison engines.
- `src/accessibility`: Axe scan and accessibility comparison.
- `src/reporters`: HTML, Markdown, JSON, and JUnit report writers.
- `src/runtime`: end-to-end orchestration.

## Story Discovery

The discovery engine first tries `index.json`, then falls back to `stories.json`. It accepts Storybook 6, 7, and 8 style indexes and filters entries to story records.

Story IDs are converted to iframe URLs:

```text
https://storybook.example.com/iframe.html?id=button-primary&viewMode=story
```

Configured state query parameters and globals are appended to those iframe URLs.

## Visual Comparison

Playwright captures base and target screenshots for every matrix entry. Pixelmatch compares same-size images and produces a diff image. If image dimensions differ, the result is classified as critical because the rendered layout changed at the viewport level.

## CSS Comparison

Screenshots are not enough for enterprise migrations. The CSS engine extracts computed styles from visible elements under the configured root selector and compares critical properties such as:

- Typography
- Spacing
- Layout
- Color
- Border
- Radius
- Shadow
- Opacity
- Effects

Ignore rules can remove noisy properties such as transitions or animations.

## Token Comparison

Token validation includes CSS custom properties from `document.documentElement`. Teams can also map environment names to token files in the config. JSON and YAML token files are flattened into dot-path keys before comparison.

## Accessibility

Axe runs against both base and target pages. The report highlights violations that are new in the target environment.

## Extension Points

The project is ready for future capabilities:

- Storybook composition graph crawling
- Per-component selectors
- Visual approval baselines
- Custom severity policies
- AI-assisted explanations
- GitHub PR comment publishing
- Dashboard storage

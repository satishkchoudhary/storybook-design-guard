# Storybook Design Guard

Storybook Design Guard is a TypeScript and Playwright platform for comparing Storybook components across environments. It helps teams validate that design-system migrations, React upgrades, rebrands, accessibility improvements, and Storybook changes do not create unintended visual drift.

Maintained by Satish Choudhary.

## Why This Exists

Component libraries often look stable until a foundational change lands. A token rename, CSS reset, font fallback, Storybook upgrade, or dependency update can shift spacing, typography, color, focus states, and layout in ways screenshots alone may not explain.

Storybook Design Guard compares a base environment against a target environment and reports:

- Visual screenshot differences
- Typography, spacing, layout, color, border, and effect drift from computed CSS
- CSS custom property and token drift
- Accessibility regressions through Axe
- Missing or newly added stories
- HTML, Markdown, JSON, and JUnit reports for local use and CI

## Recommended Repository Name

The strongest name from the candidate list is `storybook-design-guard`.

It is specific enough to communicate the core workflow, broad enough to cover design-system regression beyond raw screenshot diffs, and suitable as a package and CLI name.

## Install

```bash
npm install
npx playwright install chromium
```

## Configure

Create a config file:

```bash
npm run dev -- init
```

Then edit `design-guard.config.yaml`:

```yaml
environments:
  local: http://localhost:6006
  qa: https://qa-storybook.example.com
  prod: https://storybook.example.com

viewports:
  - name: mobile
    width: 375
    height: 812
  - name: desktop
    width: 1280
    height: 900

states:
  - name: default
    action: none
  - name: hover
    action: hover
  - name: focus
    action: focus

reports:
  outputDir: reports/design-guard
  formats: [html, markdown, json, junit]
```

See `design-guard.config.example.yaml` for a fuller configuration.

## Run

Compare production with local Storybook:

```bash
npm run compare -- --base prod --target local
```

Compare any two configured environments:

```bash
npm run compare -- --base prod --target qa
npm run compare -- --base qa --target uat
```

Limit the comparison:

```bash
npm run compare -- --base prod --target local --story "Button*" --viewport desktop --state hover
```

Run a named preset from config:

```bash
npm run compare -- --run button-suite
```

Named runs can target one story, a component family, or a full suite:

```yaml
runs:
  one-story:
    base: prod
    target: local
    stories: [button-primary]
    viewports: [desktop]
    states: [default]

  button-suite:
    base: prod
    target: qa
    stories: [button-*]
    viewports: [mobile, desktop]
    states: [default, hover, focus]
```

You can narrow a preset at runtime:

```bash
npm run compare -- --run button-suite --story "button-primary" --state hover
```

Discover stories:

```bash
npm run discover -- --env prod
```

Reports are written to `reports/design-guard` by default.

## Validation Layers

Storybook Design Guard checks multiple signals for each story, viewport, and state.

- Visual validation: base image, target image, and diff image.
- Typography validation: font family, size, weight, style, line height, spacing, alignment, and transform.
- Spacing validation: margin, padding, gap, grid, flex, and container spacing.
- Layout validation: dimensions, display, position, alignment, overflow, grid, and flex properties.
- Color validation: text, background, and border colors.
- Border and visual effects: radius, width, style, shadow, opacity, filters, and transforms.
- CSS computed style validation: structured property-level diffs.
- Token validation: CSS custom properties and optional token files.
- Component states: default, hover, focus, active, click, and custom configured states.
- Responsive validation: any configured viewport.
- Accessibility validation: Axe findings with new target violations highlighted.

## CLI

```text
storybook-design-guard compare --base prod --target local
storybook-design-guard compare --base prod --target qa
storybook-design-guard compare --base prod --target uat
storybook-design-guard compare --base qa --target uat
storybook-design-guard compare --run button-suite
storybook-design-guard discover --env prod
storybook-design-guard init
```

The package also exposes the shorter `sbdg` binary after installation.

## Outputs

- `index.html`: searchable human review report with side-by-side images.
- `report.md`: GitHub PR comment friendly summary.
- `report.json`: machine-readable integration output.
- `junit.xml`: CI/CD test result format.
- `images/`: base, target, and diff screenshots organized by environment, viewport, state, and story.

## CI

The included GitHub Actions workflow installs dependencies, builds the package, installs Chromium, runs the configured comparison, uploads reports, and publishes JUnit output for CI systems.

## Status

This repository is designed as a production-quality foundation. The AI-assisted explanation layer is intentionally left as an extension point so teams can add their own provider, policy, and data-handling controls.

# Configuration

Storybook Design Guard looks for these files by default:

- `design-guard.config.yaml`
- `design-guard.config.yml`
- `design-guard.config.json`
- `storybook-design-guard.config.yaml`
- `storybook-design-guard.config.yml`
- `storybook-design-guard.config.json`

Use `--config` to pass another path.

## Environments

Configure any number of Storybook environments.

```yaml
environments:
  local: http://localhost:6006
  dev: https://dev-storybook.example.com
  qa: https://qa-storybook.example.com
  uat: https://uat-storybook.example.com
  stage: https://stage-storybook.example.com
  prod: https://storybook.example.com
```

Any two environments can be compared:

```bash
storybook-design-guard compare --base prod --target local
storybook-design-guard compare --base qa --target uat
```

## Viewports

```yaml
viewports:
  - name: mobile
    width: 375
    height: 812
  - name: desktop
    width: 1280
    height: 900
```

## States

States describe how the page should be interacted with before screenshot and extraction.

```yaml
states:
  - name: default
    action: none
  - name: hover
    action: hover
    selector: button, a, [role='button']
  - name: focus
    action: focus
    selector: button, a, input
  - name: active
    action: active
    selector: button
```

Supported actions:

- `none`
- `hover`
- `focus`
- `active`
- `click`

States can append query parameters and Storybook globals:

```yaml
states:
  - name: disabled
    action: none
    queryParams:
      args: disabled:true
  - name: dark-mode
    action: none
    globals:
      theme: dark
```

## Thresholds

```yaml
visualThreshold:
  failOn: major
  maxDiffPixelRatio: 0.01
  maxDiffPixels: 100

cssThreshold:
  failOn: major
  maxChanges: 5

accessibilityThreshold:
  failOn: major
  maxViolations: 0
```

## Ignore Rules

```yaml
ignore:
  selectors:
    - .dynamic-date
    - .generated-id
  cssProperties:
    - animation
    - transition
  stories:
    - "*.experimental"
```

Ignored selectors are hidden before screenshots and ignored during computed style extraction.

## Tokens

```yaml
tokens:
  enabled: true
  cssCustomProperties: true
  files:
    prod: ./tokens/prod.tokens.json
    local: ./tokens/local.tokens.json
```

CSS custom properties and token-file values are merged before comparison.

## Named Runs

Named runs let teams define reusable on-demand suites in config instead of typing long CLI filters.

```yaml
runs:
  one-story:
    description: Check one Storybook story before merging a small fix.
    base: prod
    target: local
    stories:
      - button-primary
    viewports:
      - desktop
    states:
      - default

  button-suite:
    description: Check all button stories across key states.
    base: prod
    target: qa
    stories:
      - button-*
    viewports:
      - mobile
      - desktop
    states:
      - default
      - hover
      - focus

  nightly-full:
    description: Full scheduled regression run.
    base: prod
    target: stage
    stories:
      - "*"
    viewports:
      - mobile
      - tablet
      - desktop
      - wide
    states:
      - default
      - hover
      - focus
      - active
```

Run a preset:

```bash
storybook-design-guard compare --run button-suite
```

Override environments while reusing the story, viewport, and state filters:

```bash
storybook-design-guard compare --run button-suite --base prod --target branch-preview
```

Narrow a preset at runtime:

```bash
storybook-design-guard compare --run button-suite --story button-primary --state hover
```

CLI filters narrow the configured preset. This makes it safe to define a broad suite and then run one story from that suite during local debugging.

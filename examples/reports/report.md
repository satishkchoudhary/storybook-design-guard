# Storybook Design Guard Report

Base: `prod`
Target: `local`
Compared variants: `1`

| Severity | Story | Viewport | State | Visual diff | CSS changes | Token changes | New a11y |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: |
| MAJOR | `button-primary` | desktop | default | 0.160% | 2 | 1 | 0 |

## Notable diffs

### button-primary - desktop - default

Visual diff: 0.160% (1842 pixels)

CSS changes:
- `button .primary` `font-weight`: `400` -> `500`
- `button .primary` `padding`: `12px 24px` -> `10px 20px`

Token drift:
- `--radius-button`: `8px` -> `4px`

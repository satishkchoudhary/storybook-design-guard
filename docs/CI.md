# CI/CD

The repository includes a GitHub Actions workflow for pull request, nightly, and release validation.

## Required Setup

1. Commit a `design-guard.config.yaml` file.
2. Ensure each configured Storybook URL is reachable from GitHub Actions.
3. If comparing against local Storybook, start Storybook in the workflow before running the CLI.
4. Tune thresholds so intentional minor rendering differences do not fail builds.

## Example Command

```bash
npm run compare -- --base prod --target qa --output reports/design-guard
```

## Artifacts

The workflow uploads the report directory so reviewers can inspect screenshots and diffs from failed builds.

## Suggested Policies

- Pull requests: compare branch preview or QA against production.
- Nightly: compare all long-lived environments against production.
- Release: compare release candidate against production before deployment.

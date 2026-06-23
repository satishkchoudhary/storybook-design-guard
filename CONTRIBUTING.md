# Contributing

Thank you for improving Storybook Design Guard.

## Development

```bash
npm install
npx playwright install chromium
npm run typecheck
npm test
```

## Principles

- Keep the CLI predictable and scriptable.
- Prefer explicit configuration over hidden behavior.
- Treat visual, CSS, token, and accessibility checks as separate signals.
- Keep reports useful for both humans and CI systems.
- Avoid adding provider-specific AI behavior to the core package.

## Pull Requests

Please include:

- A clear problem statement.
- Tests or example output for behavior changes.
- Documentation updates for user-facing changes.
- A note on report compatibility if output schemas change.

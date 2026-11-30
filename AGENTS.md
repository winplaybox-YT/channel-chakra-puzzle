# Notes for AI agents

- Public repo: never commit private code, tokens or `node_modules`/`public/` from the private packages.
- Never change what a published post renders or says: `tests/parity.test.ts` must keep passing for posts 1-60.
- Workflows that use secrets run only on `schedule`/`workflow_dispatch` (ecosystem-hub audit).
- No upload code until ecosystem-hub moves this channel past `legacy`. Never push to `main`; open a PR.
- Checks: `npm ci && npm run private && npm run check && ./scripts/golden.sh`.

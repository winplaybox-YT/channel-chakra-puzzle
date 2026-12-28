# Notes for AI agents

- Public repo: never commit private code, tokens or `node_modules`/`public/` from the private packages.
- Never change what a published post renders or says: `tests/parity.test.ts` must keep passing for posts 1-60.
- Workflows that use secrets run only on `schedule`/`workflow_dispatch` (ecosystem-hub audit).
- Upload code is present but defaults to dry. Enable `PUBLISH_MODE=live` only after seven consecutive shadow passes; roll back by setting the repo/org variable to `PUBLISH_MODE=dry`. Live requires `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `YT_TOKEN_CHAKRA_PUZZLE`, and either `YT_TOKEN_CHAKRA_PUZZLE_CLIENT` or `YT_CLIENT_SECRET_JSON`.
- `LIVE_CHANNELS` gates each live channel individually (comma-separated; defaults to `chakra-puzzle`).
- Never push to `main`; open a PR.
- Checks: `npm ci && npm run private && npm run check && ./scripts/golden.sh`.

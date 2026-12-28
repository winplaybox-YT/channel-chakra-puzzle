# channel-chakra-puzzle

[@ChakraPuzzle](https://youtube.com/@ChakraPuzzle): a spinning odd-one-out puzzle three times a day (06:30, 08:30 and
19:30 IST), plus a long "IQ Marathon" at 18:30 IST on Mon/Wed/Fri (`chakra-marathon`). Rendered with the private `video-core` engine and the `style-neon-arcade` style, at the refs pinned in
`versions.json`.

**Status: `shadow` (dry by default).** [Winplaybox/Remotion](https://github.com/Winplaybox/Remotion) keeps publishing
this channel while this repo renders and compares the same posts. YouTube uploads are gated by `PUBLISH_MODE`; keep it
`dry` until seven consecutive shadow passes, then switch to `live`. To roll back, set the repository/org variable
`PUBLISH_MODE=dry`.
`LIVE_CHANNELS` gates live publishing per channel (comma-separated; defaults to `chakra-puzzle`).

Live uploads require `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `YT_TOKEN_CHAKRA_PUZZLE`, plus either
`YT_TOKEN_CHAKRA_PUZZLE_CLIENT` or `YT_CLIENT_SECRET_JSON`. Social fan-out remains with Remotion.

| File | What |
|---|---|
| `src/channel.ts` | Titles, descriptions, tags, captions, answer comment, quiz key, render props and voice lines for post n |
| `src/marathon.ts` | The same for marathon episode n |
| `src/channels.ts` | The two channel ids (`chakra-puzzle`, `chakra-marathon`) and what differs between them |
| `src/schedule.ts` | Both calendars: post n ↔ date + slot, publish time, due window |
| `src/looks.ts` | Look rotation from 2026-11-22 (hue-safe for colour puzzles) |
| `src/qa.ts` | Pre-publish checks: YouTube metadata limits, codec, 1080x1920, duration |
| `src/voice.ts` + `scripts/voice.py` | Voice gate: Edge TTS clip per line (retried), no overlaps, last clip sped up ≤1.15x to fit, fails on a missing/silent clip or silent render |
| `tests/golden/posts.json` | What the live repo produced for posts 1-60 (`Winplaybox/Remotion@086e147`) |
| `tests/golden/marathon.json` | The same for marathon episodes 1-60 (`Winplaybox/Remotion@e6d70e2`), props as SHA-256 |
| `tests/golden/frames/` | 12 frames of posts 1/7/15/30 and 6 of marathon episodes 1/15, rendered by the live engine |

## Workflows

| Workflow | When | Secrets | What |
|---|---|---|---|
| `ci.yml` | PR, push | none | Schedule, looks and QA tests (no private code) |
| `verify.yml` | daily, manual | `WINPLAYBOX_PRIVATE_TOKEN` | Typecheck, lint, full parity for posts 1-60 |
| `golden.yml` | weekly, manual | `WINPLAYBOX_PRIVATE_TOKEN` | Golden frames, SSIM ≥ 0.98 |
| `publish.yml` | hourly, manual | `WINPLAYBOX_PRIVATE_TOKEN`; live also needs Supabase + YouTube secrets | Dry renders + QAs slots due in 30-90 min and reads the shared ledger. Live plans slots 150-210 min ahead, then uploads only after QA and records the YouTube id with social fan-out pending |
| `shadow.yml` | daily 20:50 IST, manual | `WINPLAYBOX_PRIVATE_TOKEN` | 7-day side-by-side gate: today's posts (both channels) vs live Remotion `main` (meta, answer, props, voice, 3 frames SSIM ≥ 0.98). Compare job is read-only; a separate save job writes `shadow.json` on the `shadow` branch. 7 passing days in a row, each checked on its own day, pass the gate |

Logs are public: the private-code steps print only pass/fail. Reproduce failures locally.

## Local

```sh
npm ci && npm run private   # packs ../video-core and ../style-neon-arcade
npm run check               # typecheck, lint, parity 1-60
./scripts/golden.sh         # golden frames
npx tsx scripts/post.ts --n 70
npx tsx scripts/post.ts --channel chakra-marathon --n 22
PUBLISH_MODE=dry npx tsx scripts/upload.ts --n 70
```

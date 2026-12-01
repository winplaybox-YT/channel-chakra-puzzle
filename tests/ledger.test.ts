import { decide, ledgerEnabled, type LedgerRow } from "../src/ledger";

// No private packages and no network here, so this file also runs on pull requests.
const row = (r: Partial<LedgerRow>): LedgerRow => ({ channel: "chakra-puzzle", date: "2026-12-01", slot: 0, n: 70, status: "DONE", ...r });

test("a slot already on YouTube or DONE is skipped, so it is never posted twice", () => {
  expect(decide(70, row({ youtube_id: "abc" }))).toMatchObject({ action: "skip", youtubeId: "abc" });
  expect(decide(70, row({}))).toMatchObject({ action: "skip" });
  expect(decide(70, row({ status: "META_FAILED", youtube_id: "abc" }))).toMatchObject({ action: "skip", youtubeId: "abc" });
});

test("a slot not in the ledger, or without a YouTube id, would be posted", () => {
  expect(decide(70, undefined).action).toBe("post");
  expect(decide(70, row({ status: "META_FAILED" })).action).toBe("post");
});

test("a ledger row for a different post number stops the run", () => {
  expect(() => decide(70, row({ n: 71 }))).toThrow("#71");
});

test("the ledger is on only with both Supabase settings", () => {
  expect(ledgerEnabled({ SUPABASE_URL: "u" })).toBe(false);
  expect(ledgerEnabled({ SUPABASE_URL: "u", SUPABASE_SERVICE_ROLE_KEY: "k" })).toBe(true);
});

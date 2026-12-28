/**
 * Dry ledger check: npx tsx scripts/ledger.ts --n 70 [--channel chakra-marathon]
 * Reads the shared ledger for post n's slot and prints what an upload would do (skip if live already posted it).
 * Writes output/<post>.ledger.json. Fails if the ledger can't be read or disagrees on the post number; without
 * SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY it fails too, unless LEDGER_OPTIONAL=1.
 */
import fs from "node:fs";
import path from "node:path";
import { channelById } from "../src/channels";
import { decide, ledgerEnabled, ledgerStatus, type SlotKey } from "../src/ledger";
import { dateOfPost, slotOfPost } from "../src/schedule";

const i = process.argv.indexOf("--n");
const n = Number(process.argv[i + 1]);
if (i < 0 || !Number.isInteger(n) || n < 1) throw new Error("usage: scripts/ledger.ts --n <post> [--channel <id>]");
const c = process.argv.indexOf("--channel");
const channel = channelById(c < 0 ? undefined : process.argv[c + 1]);
const key: SlotKey = { channel: channel.id, date: dateOfPost(n, channel.calendar), slot: slotOfPost(n, channel.calendar) };
const tag = channel.tag(n);

async function main() {
  if (!ledgerEnabled()) {
    const msg = "SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set";
    if (process.env.LEDGER_OPTIONAL === "1") { console.log(`[ledger] ${msg}, skipped`); return; }
    throw new Error(msg);
  }
  const row = (await ledgerStatus([key])).find((r) => r.channel === key.channel && r.date === key.date && r.slot === key.slot);
  const d = decide(n, row);
  fs.mkdirSync("output", { recursive: true });
  fs.writeFileSync(path.join("output", `${tag}.ledger.json`), JSON.stringify({ ...key, n, row: row ?? null, decision: d }, null, 2));
  console.log(`[ledger] #${n} ${key.date} slot ${key.slot}: ${d.action} (${d.reason}) (dry, nothing uploaded)`);
}
main().catch((e: Error) => { console.error(`[ledger] ${e.message}`); process.exit(1); });

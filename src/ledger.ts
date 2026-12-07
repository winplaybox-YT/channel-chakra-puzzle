/**
 * Shared publishing ledger: the same Supabase videobot.channel_posts rows Winplaybox/Remotion writes, so a slot is posted
 * once no matter which publisher runs it. The read client is shared with video-core; `decide` remains channel-specific.
 */
export interface SlotKey { channel: string; date: string; slot: number }
export interface LedgerRow extends SlotKey { n: number; status: "DONE" | "META_FAILED"; youtube_id?: string }
export type Decision = { action: "skip"; youtubeId: string; reason: string } | { action: "post"; reason: string };

export const ledgerEnabled = (env = process.env) => !!(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY);

/** A slot with a YouTube id or DONE is already posted (by either publisher): never upload it again. */
export function decide(n: number, row: LedgerRow | undefined): Decision {
  if (row && row.n !== n) throw new Error(`ledger has #${row.n} for ${row.channel} ${row.date} slot ${row.slot}, this repo has #${n}`);
  if (row?.youtube_id) return { action: "skip", youtubeId: row.youtube_id, reason: `already on YouTube (${row.youtube_id})` };
  if (row?.status === "DONE") return { action: "skip", youtubeId: "", reason: "ledger says DONE" };
  return { action: "post", reason: row ? `ledger status ${row.status}, no YouTube id` : "not in the ledger yet" };
}

export async function ledgerStatus(items: SlotKey[], env = process.env): Promise<LedgerRow[]> {
  if (!items.length) return [];
  const client = require("@winplaybox/video-core/publish") as {
    ledgerStatus(items: SlotKey[], env?: NodeJS.ProcessEnv): Promise<LedgerRow[]>;
  };
  return client.ledgerStatus(items, env);
}

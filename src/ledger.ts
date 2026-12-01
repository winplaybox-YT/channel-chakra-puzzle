/**
 * Shared publishing ledger: the same Supabase videobot.channel_posts rows Winplaybox/Remotion writes, so a slot is posted
 * once no matter which publisher runs it. Read-only here until the upload gate; `decide` is the rule upload will follow.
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
  const url = env.SUPABASE_URL!.replace(/\/$/, ""), key = env.SUPABASE_SERVICE_ROLE_KEY!;
  const res = await fetch(`${url}/rest/v1/rpc/videobot_channel_posts_status`, {
    method: "POST", headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ p_items: items })
  });
  if (!res.ok) throw new Error(`videobot_channel_posts_status: ${res.status}`);
  return (await res.json()) as LedgerRow[];
}

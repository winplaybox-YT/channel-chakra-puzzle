/** 7-day side-by-side gate: each day, this repo's posts must match what the live Winplaybox/Remotion engine makes. Pure. */
export const SHADOW_DAYS = 7;
export const MIN_SSIM = 0.98;
export const FIELDS = ["meta", "answer", "props", "voice"] as const;
export type Snapshot = Record<(typeof FIELDS)[number], unknown>;

export interface PostCheck { n: number; slot: number; differs: string[]; ssim: number[]; pass: boolean }
export interface DayResult { date: string; liveSha: string; posts: PostCheck[]; pass: boolean }

const stable = (v: unknown): string => JSON.stringify(v, (_k, x: unknown) =>
  x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b))) : x);

export function comparePost(n: number, slot: number, ours: Snapshot, live: Snapshot, ssim: number[]): PostCheck {
  const differs: string[] = FIELDS.filter((f) => stable(ours[f]) !== stable(live[f]));
  ssim.forEach((s, i) => { if (!(s >= MIN_SSIM)) differs.push(`frame ${i + 1} SSIM ${s}`); });
  return { n, slot, differs, ssim, pass: differs.length === 0 && ssim.length > 0 };
}

export const dayResult = (date: string, liveSha: string, posts: PostCheck[]): DayResult =>
  ({ date, liveSha, posts, pass: posts.length > 0 && posts.every((p) => p.pass) });

const prevDay = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);

/** Consecutive passing days ending at `today`; a missing or failed day resets it. */
export function streak(history: Record<string, DayResult>, today: string): number {
  let n = 0;
  for (let d = today; history[d]?.pass; d = prevDay(d)) n++;
  return n;
}

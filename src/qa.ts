/** Pre-publish checks. Each returns the problems found; empty = OK. */
import type { PostMeta } from "./channel";

export interface Probe { streams: { codec_type: string; codec_name: string; width?: number; height?: number }[]; format: { duration: string } }

/** YouTube limits: title 1-100 chars, description up to 5000 bytes, tags up to 500 chars in total. */
export function qaMeta(m: PostMeta, shorts = true): string[] {
  const out: string[] = [];
  const title = [...m.title].length;
  if (title < 1 || title > 100) out.push(`title is ${title} chars (1-100)`);
  if (/[<>]/.test(m.title + m.description)) out.push("title/description contains < or >");
  const desc = Buffer.byteLength(m.description, "utf8");
  if (desc > 5000) out.push(`description is ${desc} bytes (max 5000)`);
  const tags = m.tags.reduce((s, t) => s + t.length + (t.includes(" ") ? 2 : 0), 0) + Math.max(0, m.tags.length - 1);
  if (tags > 500) out.push(`tags are ${tags} chars (max 500)`);
  if (shorts && !m.title.includes("#shorts")) out.push("title has no #shorts");
  return out;
}

export function qaVideo(p: Probe, want: { width: number; height: number; seconds: number; long?: boolean }): string[] {
  const out: string[] = [];
  const v = p.streams.find((s) => s.codec_type === "video");
  if (!v) return ["no video stream"];
  if (v.codec_name !== "h264") out.push(`video codec ${v.codec_name} (want h264)`);
  if (v.width !== want.width || v.height !== want.height) out.push(`size ${v.width}x${v.height} (want ${want.width}x${want.height})`);
  const d = Number(p.format.duration);
  if (!(Math.abs(d - want.seconds) <= 0.1)) out.push(`duration ${d}s (want ${want.seconds.toFixed(2)}s)`);
  if (!want.long && d > 60) out.push(`duration ${d}s is over the 60 s Shorts limit`);
  return out;
}

/**
 * One day of the 7-day side-by-side gate: npx tsx scripts/shadow.ts [--date YYYY-MM-DD] [--history shadow.json]
 * For each slot that day, of every channel posting that day: this repo's meta/answer/props/voice must equal the live Winplaybox/Remotion engine's
 * (checkout in LIVE_REPO_DIR at LIVE_SHA), and 3 frames rendered by both bundles (OUR_BUNDLE, LIVE_BUNDLE) need SSIM >= 0.98.
 * Writes output/shadow/day.json (a failed render or lookup fails that post, it never aborts), merges it into --history
 * and prints the passing-day streak. Exit 1 if the day fails. Dates after today are refused.
 */
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { MASTER_VIDEO } from "@winplaybox/video-core/core";
import { CHANNELS, type Channel } from "../src/channels";
import { isPostDay, postNumber, todayIST } from "../src/schedule";
import { comparePost, dayResult, mergeDay, streak, SHADOW_DAYS, type DayResult, type PostCheck, type Snapshot } from "../src/shadow";

const args = process.argv.slice(2);
const arg = (k: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
const date = arg("date") ?? todayIST();
if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > todayIST()) throw new Error(`--date ${date}: must be today or earlier (IST), or the gate could pass before the posts are due`);
const historyFile = arg("history");
const env = (k: string) => process.env[k] || (() => { throw new Error(`${k} is not set`); })();
const live = path.resolve(env("LIVE_REPO_DIR"));
const liveSha = execFileSync("git", ["-C", live, "rev-parse", "HEAD"]).toString().trim();
const tsx = path.resolve("node_modules/.bin/tsx");
const out = path.resolve("output/shadow"); fs.mkdirSync(out, { recursive: true });

const liveSnapshot = (id: string, n: number): Snapshot => JSON.parse(execFileSync(tsx, ["-e",
  `const c=require("./channels/channels").CHANNELS["${id}"];const n=${n};process.stdout.write(JSON.stringify({meta:c.meta(n),answer:c.answer?.(n),props:c.resolve(n),voice:c.voice(n)}))`], { cwd: live, maxBuffer: 16 * 1024 * 1024 }).toString());

const still = (cwd: string, bundle: string, composition: string, props: string, frame: number, png: string) =>
  execFileSync("npx", ["remotion", "still", bundle, composition, png, `--props=${props}`, `--frame=${frame}`, "--log=error"], { cwd, stdio: "inherit" });
const ssimOf = (a: string, b: string) => {
  const r = spawnSync("ffmpeg", ["-i", a, "-i", b, "-lavfi", "ssim", "-f", "null", "-"], { encoding: "utf8" });
  return Number(/All:([\d.]+)/.exec(r.stderr ?? "")?.[1] ?? 0);
};

const check = (channel: Channel, slot: number): PostCheck => {
  const n = postNumber(date, slot, channel.calendar);
  try { return { channel: channel.id, ...checkPost(channel, n, slot) }; } catch (e) { return { channel: channel.id, n, slot, differs: [`error: ${String((e as Error).message ?? e).split("\n")[0]}`], ssim: [], pass: false }; }
};

function checkPost(channel: Channel, n: number, slot: number): PostCheck {
  const props = channel.resolve(n);
  const ours: Snapshot = { meta: channel.meta(n), answer: channel.answer?.(n), props, voice: channel.voice(n) };
  const tag = channel.tag(n);
  const propsFile = path.join(out, `props-${tag}.json`);
  fs.writeFileSync(propsFile, JSON.stringify(props));
  const total = channel.durationInFrames(props);
  const ssim = [Math.round(MASTER_VIDEO.fps), Math.floor(total / 2), total - 15].map((f) => {
    const a = path.join(out, `${tag}-f${f}-ours.png`), b = path.join(out, `${tag}-f${f}-live.png`);
    still(process.cwd(), env("OUR_BUNDLE"), channel.composition, propsFile, f, a);
    still(live, env("LIVE_BUNDLE"), channel.composition, propsFile, f, b);
    return ssimOf(a, b);
  });
  return comparePost(n, slot, ours, liveSnapshot(channel.id, n), ssim);
}

const posts = Object.values(CHANNELS)
  .filter((c) => date >= c.calendar.startDate && isPostDay(date, c.calendar))
  .flatMap((c) => c.calendar.slots.map((_s, slot) => check(c, slot)));

const day = dayResult(date, todayIST(), liveSha, posts);
fs.writeFileSync(path.join(out, "day.json"), JSON.stringify(day, null, 2));
let history: Record<string, DayResult> = historyFile && fs.existsSync(historyFile) ? JSON.parse(fs.readFileSync(historyFile, "utf8")) : {};
history = mergeDay(history, day);
if (historyFile) fs.writeFileSync(historyFile, JSON.stringify(history, null, 2));
const s = streak(history, date);
const lines = [
  `${day.pass ? "✓" : "✗"} shadow ${date} vs Winplaybox/Remotion@${liveSha.slice(0, 7)}: streak ${s}/${SHADOW_DAYS}${s >= SHADOW_DAYS ? " (gate passed)" : ""}`,
  ...posts.map((p) => `  ${p.pass ? "✓" : "✗"} ${p.channel} #${p.n} slot ${p.slot} SSIM ${p.ssim.map((x) => x.toFixed(3)).join("/")}${p.differs.length ? ` differs: ${p.differs.join(", ")}` : ""}`)
];
console.log(lines.join("\n"));
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join("\n")}\n`);
if (!day.pass) process.exitCode = 1;

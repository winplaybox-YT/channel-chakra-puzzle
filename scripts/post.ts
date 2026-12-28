/**
 * Renders and QAs one post: npx tsx scripts/post.ts --n 61 | --date 2026-11-28 --slot 0, with --channel chakra-marathon
 * for the long video (default chakra-puzzle).
 * Voice: every line needs an audible clip (scripts/voice.py) or the post fails. Live mode uses this same render/QA path;
 * scripts/upload.ts uploads only after it passes.
 */
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { MASTER_VIDEO } from "@winplaybox/video-core/core";
import { channelById } from "../src/channels";
import { dateOfPost, postNumber, slotOfPost, slotTimeISO } from "../src/schedule";
import { qaMeta, qaVideo, type Probe } from "../src/qa";
import { qaAudio, qaVoice, spaceCues, tempoToFit, VOICE, type Clip } from "../src/voice";

const args = process.argv.slice(2);
const arg = (k: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };

const mode = process.env.PUBLISH_MODE || "dry";
if (mode !== "dry" && mode !== "live") throw new Error(`PUBLISH_MODE=${mode}: expected dry or live`);

const channel = channelById(arg("channel"));
const { calendar, meta, voice } = channel;
const n = arg("n") ? Number(arg("n")) : postNumber(arg("date")!, Number(arg("slot") ?? 0), calendar);
if (!Number.isInteger(n) || n < 1) throw new Error("pass --n N or --date YYYY-MM-DD --slot K");
const date = dateOfPost(n, calendar);
const slot = slotOfPost(n, calendar);
const publishAt = slotTimeISO(date, calendar.slots[slot]!);
const tag = channel.tag(n);
const outDir = path.resolve("output");
fs.mkdirSync(outDir, { recursive: true });

const props = channel.resolve(n);
const m = meta(n);
const propsFile = path.join(outDir, `${tag}.json`);
fs.writeFileSync(propsFile, JSON.stringify(props, null, 2));
fs.writeFileSync(path.join(outDir, `${tag}.meta.json`), JSON.stringify({ ...m, publishAt, channel: channel.id, n, answer: channel.answer?.(n), voice: voice(n) }, null, 2));

// Voice gate: every line must have an audible clip, or the post fails (never a silent video).
const lines = voice(n);
const audioDir = path.join("public", "audio", tag);
const specFile = path.join(outDir, `${tag}.voice.json`);
fs.writeFileSync(specFile, JSON.stringify(lines, null, 2));
const py = process.env.PYTHON || "python3";
try {
  execFileSync(py, ["scripts/voice.py", "--spec", specFile, "--out", audioDir, "--voice", VOICE.edge, `--rate=${VOICE.rate}`], { stdio: "inherit" });
} catch { /* qaVoice reports each missing clip */ }
const meanDb = (f: string): number | null => {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", f, "-af", "volumedetect", "-f", "null", "-"], { encoding: "utf8" });
  const m = /mean_volume: (-?[\d.]+) dB/.exec(r.stderr ?? "");
  return m ? Number(m[1]) : null;
};
const seconds = (f: string) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim()) || 0;
const measure = (): Clip[] => lines.filter((l) => fs.existsSync(path.join(audioDir, l.file))).map((l) => {
  const f = path.join(audioDir, l.file);
  return { file: l.file, at: l.at, dur: seconds(f), meanDb: meanDb(f) ?? -Infinity };
});
const videoSeconds = channel.durationInFrames(props) / MASTER_VIDEO.fps;
let clips = measure();
for (const [file, tempo] of tempoToFit(clips, videoSeconds)) {
  const f = path.join(audioDir, file);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", f, "-af", `atempo=${tempo}`, "-ar", "48000", "-ac", "1", `${f}.tmp.wav`]);
  fs.renameSync(`${f}.tmp.wav`, f);
  console.log(`[voice] ${file} sped up x${tempo} to end inside the video`);
}
clips = measure();
const voiceProblems = qaVoice(lines, clips, videoSeconds, channel.minClipDb);
(props as { voice?: unknown }).voice = spaceCues(clips).map((c) => ({ src: `audio/${tag}/${c.file}`, at: c.at }));
fs.writeFileSync(propsFile, JSON.stringify(props, null, 2));
console.log(`[voice] ${clips.length}/${lines.length} clips`);

const video = path.join(outDir, `${tag}.mp4`);
execFileSync("npx", ["remotion", "render", "src/index.tsx", channel.composition, video, `--props=${propsFile}`, "--crf=23", "--log=error"], { stdio: "inherit" });

const probe = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height:format=duration", "-of", "json", video]).toString()) as Probe;
const audioCodecs = probe.streams.filter((s) => s.codec_type === "audio").map((s) => s.codec_name);
const problems = [...qaMeta(m, channel.shorts), ...qaVideo(probe, { width: channel.width, height: channel.height, seconds: videoSeconds, long: !channel.shorts }), ...voiceProblems, ...qaAudio(audioCodecs, meanDb(video))];
const line = `${problems.length ? "✗" : "✓"} ${channel.id} #${n} ${date} slot ${slot} → ${publishAt} (${mode === "dry" ? "dry, not uploaded" : "live, upload follows QA"}): ${m.title}`;
console.log(line);
for (const p of problems) console.log(`  ✗ ${p}`);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${line}\n${problems.map((p) => `- ✗ ${p}\n`).join("")}`);
if (problems.length) process.exitCode = 1;

import { ledgerRecord, uploadYouTube, type YouTubePostMeta } from "@winplaybox/video-core/publish";
import { channelById } from "../src/channels";
import { decide, ledgerEnabled, ledgerStatus, type SlotKey } from "../src/ledger";
import { dateOfPost, liveChannels, slotOfPost, slotTimeISO } from "../src/schedule";

const message = (error: unknown) => error instanceof Error ? error.message : String(error);

export async function runUpload(args = process.argv.slice(2), env = process.env): Promise<void> {
  const mode = env.PUBLISH_MODE || "dry";
  if (mode === "dry") {
    console.log("dry, nothing uploaded");
    return;
  }
  if (mode !== "live") throw new Error(`PUBLISH_MODE=${mode}: expected dry or live`);

  const c = args.indexOf("--channel");
  const channel = channelById(c < 0 ? undefined : args[c + 1]);
  if (!liveChannels(env).includes(channel.id)) throw new Error(`${channel.id} is not in LIVE_CHANNELS (still in shadow)`);

  const missing = [
    ...(!env.SUPABASE_URL ? ["SUPABASE_URL"] : []),
    ...(!env.SUPABASE_SERVICE_ROLE_KEY ? ["SUPABASE_SERVICE_ROLE_KEY"] : []),
    ...(!env.YT_TOKEN_CHAKRA_PUZZLE ? ["YT_TOKEN_CHAKRA_PUZZLE"] : []),
    ...(!env.YT_TOKEN_CHAKRA_PUZZLE_CLIENT && !env.YT_CLIENT_SECRET_JSON
      ? ["YT_TOKEN_CHAKRA_PUZZLE_CLIENT or YT_CLIENT_SECRET_JSON"]
      : []),
  ];
  if (missing.length) throw new Error(`missing required environment variable(s): ${missing.join(", ")}`);
  if (!ledgerEnabled(env)) throw new Error("missing required Supabase ledger settings");

  const index = args.indexOf("--n");
  const n = index < 0 ? NaN : Number(args[index + 1]);
  if (!Number.isInteger(n) || n < 1) throw new Error("usage: scripts/upload.ts --n <post> [--channel <id>]");

  const date = dateOfPost(n, channel.calendar);
  const slot = slotOfPost(n, channel.calendar);
  const key: SlotKey = { channel: channel.id, date, slot };
  let rows;
  try {
    rows = await ledgerStatus([key], env);
  } catch (error) {
    throw new Error(`ledger read failed; refusing upload: ${message(error)}`);
  }
  const row = rows.find((candidate) => candidate.channel === key.channel && candidate.date === key.date && candidate.slot === key.slot);
  const decision = decide(n, row);
  if (decision.action === "skip") {
    console.log(`[upload] #${n} ${date} slot ${slot}: skipped (${decision.reason})`);
    return;
  }

  const postMeta = channel.meta(n);
  const youtubeMeta: YouTubePostMeta = {
    title: postMeta.title,
    description: postMeta.description,
    tags: postMeta.tags,
    categoryId: postMeta.categoryId,
    language: postMeta.language,
  };
  const youtubeId = await uploadYouTube({
    video: `output/${channel.tag(n)}.mp4`,
    meta: youtubeMeta,
    publishAt: slotTimeISO(date, channel.calendar.slots[slot]!),
    tokenJson: env.YT_TOKEN_CHAKRA_PUZZLE!,
    clientSecretJson: env.YT_TOKEN_CHAKRA_PUZZLE_CLIENT || env.YT_CLIENT_SECRET_JSON!,
  });
  try {
    await ledgerRecord({ ...key, n, status: "DONE", youtubeId, meta: "pending" }, env);
  } catch (error) {
    throw new Error(`YouTube upload succeeded as ${youtubeId}, but ledger recording failed: ${message(error)}`);
  }
  console.log(`[upload] #${n} ${date} slot ${slot}: uploaded as ${youtubeId}; social fan-out remains pending`);
}

export async function main(args = process.argv.slice(2), env = process.env): Promise<void> {
  try {
    await runUpload(args, env);
  } catch (error) {
    console.error(`[upload] ${message(error)}`);
    process.exitCode = 1;
  }
}

if (require.main === module) void main();

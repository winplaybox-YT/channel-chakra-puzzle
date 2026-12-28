/** Prints every channel's slots in the dry (+30) or live (+150) minute lead window. */
import { CALENDARS, dueSlots, liveChannels, type ChannelId } from "../src/schedule";

const args = process.argv.slice(2);
const arg = (k: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
const mode = process.env.PUBLISH_MODE || "dry";
if (mode !== "dry" && mode !== "live") throw new Error(`PUBLISH_MODE=${mode}: expected dry or live`);
const from = arg("from") ? Date.parse(arg("from")!) : Math.floor(Date.now() / 3_600_000) * 3_600_000;
const leadMinutes = mode === "live" ? 150 : 30;
const channels: ChannelId[] = mode === "live" ? liveChannels() : Object.keys(CALENDARS) as ChannelId[];
const include = channels.flatMap((channel) => dueSlots(from, Number(arg("hours") ?? 1), leadMinutes, CALENDARS[channel]).map((s) => ({ channel, ...s })));
process.stdout.write(JSON.stringify({ include }));

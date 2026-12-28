import marathon from "./golden/marathon.json";
import golden from "./golden/posts.json";
import { CALENDARS, dateOfPost, dueSlots, liveChannels, postNumber, slotOfPost, slotTimeISO, SLOTS } from "../src/schedule";
import { lookFor } from "../src/looks";
import { parseCell } from "../src/quiz";
import { qaMeta, qaVideo } from "../src/qa";

// No private packages here, so this file also runs on pull requests.
describe("schedule parity with the live channel (posts 1-60)", () => {
  it.each(golden.posts.map((p) => [p.n, p] as const))("post %i", (n, p) => {
    expect(dateOfPost(n)).toBe(p.date);
    expect(slotOfPost(n)).toBe(p.slot);
    expect(postNumber(p.date, p.slot)).toBe(n);
    expect(slotTimeISO(p.date, SLOTS[p.slot]!)).toBe(p.publishAt);
    expect(lookFor(n, p.date, p.props.oddRule)).toBe((p.props as { style?: string }).style);
    expect(p.meta.title).toContain(`Puzzle #${n} `);
    expect(qaMeta(p.meta)).toEqual([]);
  });
});

describe("marathon schedule parity with the live channel (episodes 1-60)", () => {
  const cal = CALENDARS["chakra-marathon"];
  it.each(marathon.posts.map((p) => [p.n, p] as const))("episode %i", (n, p) => {
    expect(dateOfPost(n, cal)).toBe(p.date);
    expect(slotOfPost(n, cal)).toBe(p.slot);
    expect(postNumber(p.date, p.slot, cal)).toBe(n);
    expect(slotTimeISO(p.date, cal.slots[p.slot]!)).toBe(p.publishAt);
    expect(p.meta.title).toContain(`IQ Marathon #${n} `);
    expect(qaMeta(p.meta, false)).toEqual([]);
  });
});

test("the marathon is due only on Mon/Wed/Fri at 18:30 IST", () => {
  const cal = CALENDARS["chakra-marathon"];
  expect(dueSlots(Date.parse("2026-11-13T12:00:00Z"), 1, 30, cal)).toEqual([{ n: 2, date: "2026-11-13", slot: 0, publishAt: "2026-11-13T13:00:00.000Z" }]);
  expect(dueSlots(Date.parse("2026-11-14T12:00:00Z"), 1, 30, cal)).toEqual([]);
  expect(dueSlots(Date.parse("2026-11-09T12:00:00Z"), 1, 30, cal)).toEqual([]);
  expect(() => postNumber("2026-11-14", 0, cal)).toThrow("not a posting day");
});

test("long videos skip the Shorts-only limits", () => {
  const probe = { streams: [{ codec_type: "video", codec_name: "h264", width: 1920, height: 1080 }], format: { duration: "537" } };
  expect(qaVideo(probe, { width: 1920, height: 1080, seconds: 537, long: true })).toEqual([]);
});

test("dry due window is 30-90 min ahead, like the live scripts/due.ts", () => {
  expect(dueSlots(Date.parse("2026-11-30T00:00:00Z"))).toEqual([{ n: 67, date: "2026-11-30", slot: 0, publishAt: "2026-11-30T01:00:00.000Z" }]);
  expect(dueSlots(Date.parse("2026-11-30T01:00:00Z"))).toEqual([]);
  expect(dueSlots(Date.parse("2026-11-07T00:00:00Z"))).toEqual([]);
});

test("live due window starts 150 min ahead and ends 210 min ahead", () => {
  expect(dueSlots(Date.parse("2026-11-30T00:30:00Z"), 1, 150)).toEqual([
    { n: 68, date: "2026-11-30", slot: 1, publishAt: "2026-11-30T03:00:00.000Z" },
  ]);
  expect(dueSlots(Date.parse("2026-11-29T23:30:00Z"), 1, 150)).toEqual([]);
});

test("live channels default to chakra-puzzle and parse trimmed comma-separated ids", () => {
  expect(liveChannels({})).toEqual(["chakra-puzzle"]);
  expect(liveChannels({ LIVE_CHANNELS: " , " })).toEqual(["chakra-puzzle"]);
  expect(liveChannels({ LIVE_CHANNELS: " chakra-puzzle, chakra-marathon " })).toEqual(["chakra-puzzle", "chakra-marathon"]);
});

test("live channels reject unknown ids", () => {
  expect(() => liveChannels({ LIVE_CHANNELS: "chakra-puzzle,unknown" })).toThrow("unknown channel(s): unknown");
});

test("comment guesses", () => {
  expect(parseCell("Row 5 #9", 20, 12)).toEqual([5, 9]);
  expect(parseCell("5", 20, 12)).toBe("partial");
  expect(parseCell("row 5 #13", 20, 12)).toBeNull();
});

test("video QA catches wrong size, codec and length", () => {
  const probe = (w: number, codec: string, d: string) => ({ streams: [{ codec_type: "video", codec_name: codec, width: w, height: 1920 }], format: { duration: d } });
  expect(qaVideo(probe(1080, "h264", "20.0"), { width: 1080, height: 1920, seconds: 20 })).toEqual([]);
  expect(qaVideo(probe(720, "hevc", "25"), { width: 1080, height: 1920, seconds: 20 })).toEqual(["video codec hevc (want h264)", "size 720x1920 (want 1080x1920)", "duration 25s (want 20.00s)"]);
});

import { execFileSync } from "node:child_process";

const runDue = (mode: string, from: string, liveChannels?: string) => {
  const env: NodeJS.ProcessEnv = { ...process.env, PUBLISH_MODE: mode };
  delete env.LIVE_CHANNELS;
  if (liveChannels !== undefined) env.LIVE_CHANNELS = liveChannels;
  const output = execFileSync("node_modules/.bin/tsx", ["scripts/due.ts", "--from", from], { encoding: "utf8", env });
  return JSON.parse(output).include as { channel: string }[];
};

test("live due excludes chakra-marathon by default", () => {
  const include = runDue("live", "2026-11-16T10:00:00.000Z");
  expect(include.some(({ channel }) => channel === "chakra-marathon")).toBe(false);
});

test("live due includes chakra-marathon when explicitly enabled", () => {
  const include = runDue("live", "2026-11-16T10:00:00.000Z", "chakra-puzzle,chakra-marathon");
  expect(include).toEqual(expect.arrayContaining([
    expect.objectContaining({ channel: "chakra-marathon", date: "2026-11-16", publishAt: "2026-11-16T13:00:00.000Z" }),
  ]));
});

test("dry due includes chakra-marathon regardless of live channel configuration", () => {
  const include = runDue("dry", "2026-11-16T12:00:00.000Z");
  expect(include).toEqual(expect.arrayContaining([
    expect.objectContaining({ channel: "chakra-marathon", date: "2026-11-16", publishAt: "2026-11-16T13:00:00.000Z" }),
  ]));
});

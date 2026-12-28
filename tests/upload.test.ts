import * as publish from "@winplaybox/video-core/publish";
import { CHANNEL } from "../src/channel";
import { main, runUpload } from "../scripts/upload";
import { dateOfPost, slotOfPost, slotTimeISO } from "../src/schedule";

jest.mock("@winplaybox/video-core/publish", () => ({
  ledgerRecord: jest.fn(),
  ledgerStatus: jest.fn(),
  uploadYouTube: jest.fn(),
}));

const ledgerRecord = jest.mocked(publish.ledgerRecord);
const ledgerStatus = jest.mocked(publish.ledgerStatus);
const uploadYouTube = jest.mocked(publish.uploadYouTube);
const n = 70;
const date = dateOfPost(n);
const slot = slotOfPost(n);
const liveEnv: NodeJS.ProcessEnv = {
  PUBLISH_MODE: "live",
  SUPABASE_URL: "https://supabase.example.invalid",
  SUPABASE_SERVICE_ROLE_KEY: "test-service-role",
  YT_TOKEN_CHAKRA_PUZZLE: "test-token-json",
  YT_CLIENT_SECRET_JSON: "test-client-json",
};

let originalExitCode: typeof process.exitCode;
beforeEach(() => {
  jest.clearAllMocks();
  ledgerRecord.mockResolvedValue(undefined);
  ledgerStatus.mockResolvedValue([]);
  uploadYouTube.mockResolvedValue("test-video-id");
  originalExitCode = process.exitCode;
  process.exitCode = undefined;
  jest.spyOn(console, "log").mockImplementation(() => {});
  jest.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  jest.restoreAllMocks();
  process.exitCode = originalExitCode;
});

test("dry mode defaults to a no-op without calling publishing APIs", async () => {
  await runUpload([], {});
  expect(console.log).toHaveBeenCalledWith("dry, nothing uploaded");
  expect(ledgerStatus).not.toHaveBeenCalled();
  expect(uploadYouTube).not.toHaveBeenCalled();
  expect(ledgerRecord).not.toHaveBeenCalled();
});

test("skips a post already recorded in the ledger", async () => {
  ledgerStatus.mockResolvedValue([{
    channel: CHANNEL.id, date, slot, n, status: "DONE", youtube_id: "already-posted",
  }]);
  await runUpload(["--n", String(n)], liveEnv);
  expect(uploadYouTube).not.toHaveBeenCalled();
  expect(ledgerRecord).not.toHaveBeenCalled();
});

test("uploads a post and records its id with pending social fan-out", async () => {
  await runUpload(["--n", String(n)], liveEnv);
  expect(uploadYouTube).toHaveBeenCalledWith(expect.objectContaining({
    video: "output/post-070.mp4",
    publishAt: slotTimeISO(date, CHANNEL.slots[slot]!),
    tokenJson: liveEnv.YT_TOKEN_CHAKRA_PUZZLE,
    clientSecretJson: liveEnv.YT_CLIENT_SECRET_JSON,
  }));
  expect(ledgerRecord).toHaveBeenCalledWith({
    channel: CHANNEL.id, date, slot, n, status: "DONE", youtubeId: "test-video-id", meta: "pending",
  }, liveEnv);
});

test("uploads the marathon under its own ledger channel and calendar", async () => {
  const marathonLiveEnv = { ...liveEnv, LIVE_CHANNELS: "chakra-puzzle,chakra-marathon" };
  await runUpload(["--channel", "chakra-marathon", "--n", "2"], marathonLiveEnv);
  expect(uploadYouTube).toHaveBeenCalledWith(expect.objectContaining({
    video: "output/marathon-002.mp4",
    publishAt: "2026-11-13T13:00:00.000Z",
    tokenJson: liveEnv.YT_TOKEN_CHAKRA_PUZZLE,
  }));
  expect(ledgerRecord).toHaveBeenCalledWith(expect.objectContaining({ channel: "chakra-marathon", date: "2026-11-13", slot: 0, n: 2 }), marathonLiveEnv);
});

test("blocks a shadow-only channel before reading or writing the ledger or uploading", async () => {
  await expect(runUpload(["--channel", "chakra-marathon", "--n", "2"], liveEnv))
    .rejects.toThrow("chakra-marathon is not in LIVE_CHANNELS (still in shadow)");
  expect(ledgerStatus).not.toHaveBeenCalled();
  expect(ledgerRecord).not.toHaveBeenCalled();
  expect(uploadYouTube).not.toHaveBeenCalled();
});

test("uses the optional channel-specific OAuth client when configured", async () => {
  const env = { ...liveEnv, YT_TOKEN_CHAKRA_PUZZLE_CLIENT: "test-channel-client-json" };
  await runUpload(["--n", String(n)], env);
  expect(uploadYouTube).toHaveBeenCalledWith(expect.objectContaining({
    clientSecretJson: "test-channel-client-json",
  }));
});

test("missing live secrets set a non-zero exit code and name the missing variables", async () => {
  await main(["--n", String(n)], { PUBLISH_MODE: "live" });
  expect(process.exitCode).toBe(1);
  expect(console.error).toHaveBeenCalledWith(expect.stringContaining("SUPABASE_URL"));
  expect(console.error).toHaveBeenCalledWith(expect.stringContaining("SUPABASE_SERVICE_ROLE_KEY"));
  expect(console.error).toHaveBeenCalledWith(expect.stringContaining("YT_TOKEN_CHAKRA_PUZZLE"));
  expect(console.error).toHaveBeenCalledWith(expect.stringContaining("YT_CLIENT_SECRET_JSON"));
  expect(ledgerStatus).not.toHaveBeenCalled();
});

test("ledger read failures stop the upload and set a non-zero exit code", async () => {
  ledgerStatus.mockRejectedValue(new Error("RPC unavailable"));
  await main(["--n", String(n)], liveEnv);
  expect(process.exitCode).toBe(1);
  expect(console.error).toHaveBeenCalledWith(expect.stringContaining("ledger read failed"));
  expect(uploadYouTube).not.toHaveBeenCalled();
});

test("a ledger record failure reports the uploaded video id and sets a non-zero exit code", async () => {
  ledgerRecord.mockRejectedValue(new Error("RPC unavailable"));
  await main(["--n", String(n)], liveEnv);
  expect(process.exitCode).toBe(1);
  expect(console.error).toHaveBeenCalledWith(expect.stringContaining("test-video-id"));
  expect(console.error).toHaveBeenCalledWith(expect.stringContaining("ledger recording failed"));
});

import { comparePost, dayResult, mergeDay, streak, SHADOW_DAYS, type DayResult, type Snapshot } from "../src/shadow";

// No private packages here, so this file also runs on pull requests.
const snap = (title: string): Snapshot => ({ meta: { title, tags: ["a"] }, answer: "x", props: { n: 1 }, voice: [] });

test("a post passes only when every field matches and every frame is >= 0.98 SSIM", () => {
  expect(comparePost(70, 0, snap("t"), { ...snap("t"), meta: { tags: ["a"], title: "t" } }, [0.99, 1]).pass).toBe(true);
  expect(comparePost(70, 0, snap("t"), snap("u"), [1]).differs).toEqual(["meta"]);
  expect(comparePost(70, 0, snap("t"), snap("t"), [0.97]).differs).toEqual(["frame 1 SSIM 0.97"]);
  expect(comparePost(70, 0, snap("t"), snap("t"), []).pass).toBe(false);
});

test("the streak counts consecutive passing days and resets on a gap or a failure", () => {
  const day = (date: string, pass: boolean): DayResult => dayResult(date, date, "sha", [{ n: 1, slot: 0, differs: pass ? [] : ["meta"], ssim: [1], pass }]);
  const h: Record<string, DayResult> = {};
  for (let i = 1; i <= 9; i++) { const d = `2026-12-0${i}`; h[d] = day(d, i !== 2); }
  expect(streak(h, "2026-12-09")).toBe(SHADOW_DAYS);
  expect(streak(h, "2026-12-02")).toBe(0);
  delete h["2026-12-05"];
  expect(streak(h, "2026-12-09")).toBe(4);
  h["2026-12-05"] = { ...day("2026-12-05", true), ranOn: "2026-12-09" };
  expect(streak(h, "2026-12-09")).toBe(4);
  expect(dayResult("2026-12-10", "2026-12-10", "sha", []).pass).toBe(false);
});

test("a backfill never replaces the result checked on the day itself", () => {
  const onDay = dayResult("2026-12-01", "2026-12-01", "a", [{ n: 70, slot: 0, differs: [], ssim: [1], pass: true }]);
  const late = dayResult("2026-12-01", "2026-12-03", "b", [{ n: 70, slot: 0, differs: ["meta"], ssim: [1], pass: false }]);
  expect(mergeDay({ "2026-12-01": onDay }, late)["2026-12-01"]).toBe(onDay);
  expect(mergeDay({}, late)["2026-12-01"]).toBe(late);
  const rerun = { ...onDay, liveSha: "c" };
  expect(mergeDay({ "2026-12-01": onDay }, rerun)["2026-12-01"]).toBe(rerun);
});

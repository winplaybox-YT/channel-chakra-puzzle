import { createHash } from "node:crypto";
import marathonGolden from "./golden/marathon.json";
import golden from "./golden/posts.json";
import { answer, meta, quiz, resolve, voice } from "../src/channel";
import * as marathon from "../src/marathon";

// Needs the private packages. Golden data: every value the live repo produced for posts 1-60 (published titles,
// descriptions, answers and auto-reply keys depend on them).
describe("channel parity with Winplaybox/Remotion (posts 1-60)", () => {
  it.each(golden.posts.map((p) => [p.n, p] as const))("post %i", (n, p) => {
    expect(meta(n)).toEqual(p.meta);
    expect(answer(n)).toBe(p.answer);
    expect(quiz.key(n)).toEqual(p.quiz.key);
    expect(quiz.label(quiz.key(n))).toBe(p.quiz.label);
    expect(quiz.parse(p.quiz.label)).toEqual(p.quiz.key);
    expect(resolve(n)).toEqual(p.props);
    expect(voice(n)).toEqual(p.voice);
  });
});

// Props are large, so the golden file keeps their SHA-256. They carry every level's answer.
describe("marathon parity with Winplaybox/Remotion (episodes 1-60)", () => {
  it.each(marathonGolden.posts.map((p) => [p.n, p] as const))("episode %i", (n, p) => {
    expect(marathon.meta(n)).toEqual(p.meta);
    expect(createHash("sha256").update(JSON.stringify(marathon.resolve(n))).digest("hex")).toBe(p.propsSha256);
    expect(marathon.voice(n)).toEqual(p.voice);
  });
});

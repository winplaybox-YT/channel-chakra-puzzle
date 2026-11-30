import golden from "./golden/posts.json";
import { answer, meta, quiz, resolve, voice } from "../src/channel";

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

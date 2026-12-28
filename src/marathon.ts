/**
 * Chakra Puzzle Marathon (weekly long video), ported from the "chakra-marathon" entry of Winplaybox/Remotion
 * channels/channels.ts. Same YouTube channel as Chakra Puzzle. tests/parity.test.ts checks episodes 1-60.
 */
import { marathonChapters, marathonForEpisode, marathonVoiceLines, type Marathon } from "@winplaybox/style-neon-arcade";
import type { PostMeta } from "./channel";
import { CALENDARS } from "./schedule";

export const MARATHON = {
  id: "chakra-marathon",
  name: "Chakra Puzzle Marathon",
  composition: "ChakraMarathon",
  startDate: CALENDARS["chakra-marathon"].startDate,
  slots: CALENDARS["chakra-marathon"].slots,
} as const;

export const resolve = (n: number): Marathon => marathonForEpisode(n);

export const voice = (n: number) => marathonVoiceLines(marathonForEpisode(n));

export function meta(n: number): PostMeta {
  const m = marathonForEpisode(n);
  return {
    title: `25 Puzzles + Bonus 🧠 Kitne solve kar paoge? | IQ Marathon #${n} (Odd One Out, Hindi)`,
    description: [
      "Paper-pen lo ✍️ har sahi jawab = +1 point. Level 1-20 ka jawab turant, EXPERT levels ka jawab video ke END mein, aur BONUS level ka jawab AGLE episode mein!",
      m.prevBonus ? `Pichhle episode ke bonus ka jawab: ${m.prevBonus}` : "",
      "", "⏱️ Chapters", marathonChapters(m), "",
      "Comment mein apna score likho 👇 23+ = TOP 1% 🏆",
      "Roz naye puzzles (Shorts) + har Mon/Wed/Fri Marathon — subscribe @ChakraPuzzle",
      "#puzzle #brainteaser #oddoneout #iqtest #dimaagkapuzzle #puzzlegame"
    ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n"),
    tags: ["puzzle", "brain teaser", "iq test", "odd one out", "puzzle challenge", "hindi puzzle", "dimaag ka puzzle", "find the odd one", "25 puzzles", "brain test"],
    caption: `IQ Marathon #${n}: 25 puzzles + bonus 🧠 Kitne solve kar paoge?\nPehle 2 levels yahan — baaki 23 + BONUS YouTube pe!\n#puzzle #brainteaser #iqtest #reels`,
    teaser: { start: m.hookSeconds, length: m.levels.slice(0, 2).reduce((a, l) => a + l.levelCard + l.play + l.reveal, 0), banner: "Baaki 23 levels YouTube pe" },
    language: "hi",
    categoryId: "20",
  };
}

/**
 * Chakra Puzzle channel config, ported from the "chakra-puzzle" entry of Winplaybox/Remotion channels/channels.ts.
 * Published posts depend on these exact strings: tests/parity.test.ts checks posts 1-60 against the live repo.
 */
import { ASK_META, chakraPuzzleForDay, chakraVoiceLines, oddCellOf, type OddOrbit } from "@winplaybox/style-neon-arcade";
import { lookFor } from "./looks";
import { parseCell, type Quiz } from "./quiz";
import { dateOfPost, SLOTS, START_DATE } from "./schedule";

export const CHANNEL = {
  id: "chakra-puzzle",
  name: "Chakra Puzzle",
  composition: "ChakraPuzzle",
  startDate: START_DATE,
  slots: SLOTS,
  youtubeHandle: "@ChakraPuzzle",
  youtubeTokenSecret: "YT_TOKEN_CHAKRA_PUZZLE",
  metaSecretPrefix: "META_CHAKRA",
  pinterestSecretPrefix: "PINTEREST_CHAKRA",
  answerInNextFrom: 4,
} as const;

const PUZZLE_TAGS = ["puzzle", "brain teaser", "brain test", "odd one out", "iq test", "focus test", "shorts"];

export interface PostMeta {
  title: string; description: string; tags: string[]; caption: string; language: string; categoryId: string;
  /** Long videos: the slice of the video that becomes the Instagram / Facebook teaser. */
  teaser?: { start: number; length: number; banner: string };
}

/** Render props for post n, with its channel look. */
export function resolve(n: number): OddOrbit {
  const p = chakraPuzzleForDay(n);
  const style = lookFor(n, dateOfPost(n), p.oddRule);
  return style ? { ...p, style } : p;
}

export const voice = (n: number) => chakraVoiceLines(chakraPuzzleForDay(n));

export const quiz: Quiz = {
  key: (n) => { const { row, col } = oddCellOf(chakraPuzzleForDay(n)); return [row, col]; },
  parse: (t) => parseCell(t, 20, 12),
  label: ([r, c]) => `ROW ${r} · #${c}`,
  how: "Row + number, jaise: Row 5 #9",
};

export function answer(n: number): string {
  const { row, col } = oddCellOf(chakraPuzzleForDay(n));
  return `✅ JAWAB: ROW ${row} · #${col}\nAapne pakda? Reply mein batao 👇\nKal naya puzzle — follow karo, sabse pehle khelo! 🎮`;
}

export function meta(n: number): PostMeta {
  const p = chakraPuzzleForDay(n);
  const ask = n >= CHANNEL.answerInNextFrom;
  return {
    title: `${p.title.charAt(0)}${p.title.slice(1).toLowerCase()} 👀 Puzzle #${n} (${p.difficulty}) #shorts`,
    description: ask
      ? `${p.subtitle}\nPuzzle #${n} · ${p.difficulty.toUpperCase()} · ROW + NUMBER\n${ASK_META.description}\n\nRoz naya puzzle — subscribe @ChakraPuzzle\n#puzzle #brainteaser #oddoneout #iqtest #dimaagkapuzzle #shorts`
      : `${p.subtitle}\nPuzzle #${n} · ${p.difficulty.toUpperCase()} · jawab end mein.\nReveal se pehle ROW + NUMBER comment karo!\n\nRoz naya puzzle — subscribe @ChakraPuzzle\n#puzzle #brainteaser #oddoneout #iqtest #dimaagkapuzzle #shorts`,
    tags: [...PUZZLE_TAGS, "find the odd one", "spinning puzzle", p.element],
    caption: ask ? `Puzzle #${n} — ${p.subtitle}\n${ASK_META.caption}\n#puzzle #brainteaser #oddoneout #iqtest #reels` : `Puzzle #${n} — ${p.subtitle} ROW + NUMBER comment karo 👇\n#puzzle #brainteaser #oddoneout #iqtest #reels`,
    language: "hi",
    categoryId: "20",
  };
}

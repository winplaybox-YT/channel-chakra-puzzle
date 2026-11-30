/** Look rotation, copied from Winplaybox/Remotion channels/looks.ts. Posts before LOOKS_FROM keep no look. */
export const LOOK = {
  from: "2026-11-22",
  signature: "neon-glow",
  rotation: ["neon-glow", "crt-arcade", "neon-glow", "rangoli-festive", "neon-glow", "crt-arcade", "sci-fi-hud"],
} as const;

/** The look for post n on `date`. A colour-coded ("tint") puzzle always wears the hue-safe signature. */
export function lookFor(n: number, date: string, oddRule?: string): string | undefined {
  if (date < LOOK.from || n < 1) return undefined;
  return oddRule === "tint" ? LOOK.signature : LOOK.rotation[(n - 1) % LOOK.rotation.length];
}

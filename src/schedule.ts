/** Slot maths, copied from Winplaybox/Remotion channels/channels.ts (daily channels only). Post n is fixed forever. */
export const START_DATE = "2026-11-08";
export const SLOTS = ["06:30", "08:30", "19:30"] as const;

const addDays = (date: string, k: number) => new Date(Date.parse(`${date}T00:00:00Z`) + k * 86_400_000).toISOString().slice(0, 10);

/** Today's date in Asia/Kolkata as YYYY-MM-DD. */
export function todayIST(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function dayNumber(date: string): number {
  const d = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${START_DATE}T00:00:00Z`)) / 86_400_000) + 1;
  if (d < 1) throw new Error(`${date} is before startDate ${START_DATE}`);
  return d;
}

export function postNumber(date: string, slot: number): number {
  if (!Number.isInteger(slot) || slot < 0 || slot >= SLOTS.length) throw new Error(`slot ${slot} out of range 0..${SLOTS.length - 1}`);
  return (dayNumber(date) - 1) * SLOTS.length + slot + 1;
}

export function dateOfPost(n: number): string {
  return addDays(START_DATE, Math.floor((n - 1) / SLOTS.length));
}

export const slotOfPost = (n: number): number => (n - 1) % SLOTS.length;

/** ISO timestamp for a date + "HH:MM" IST slot. */
export function slotTimeISO(date: string, hhmm: string): string {
  return new Date(`${date}T${hhmm}:00+05:30`).toISOString();
}

export interface Slot { n: number; date: string; slot: number; publishAt: string }

/** Slots from leadMinutes to leadMinutes + 60*hours min after `from` (top of the hour). */
export function dueSlots(from: number, hours = 1, leadMinutes = 30): Slot[] {
  const out: Slot[] = [];
  for (const k of [-1, 0, 1]) {
    const date = todayIST(new Date(from + k * 86_400_000));
    if (date < START_DATE) continue;
    SLOTS.forEach((hhmm, slot) => {
      const publishAt = slotTimeISO(date, hhmm);
      const t = Date.parse(publishAt);
      if (t >= from + leadMinutes * 60_000 && t < from + (leadMinutes + hours * 60) * 60_000) out.push({ n: postNumber(date, slot), date, slot, publishAt });
    });
  }
  return out;
}

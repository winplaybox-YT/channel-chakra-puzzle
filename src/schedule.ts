/** Slot maths, copied from Winplaybox/Remotion channels/channels.ts. Post n is fixed forever. */
export const START_DATE = "2026-11-08";
export const SLOTS = ["06:30", "08:30", "19:30"] as const;

const addDays = (date: string, k: number) => new Date(Date.parse(`${date}T00:00:00Z`) + k * 86_400_000).toISOString().slice(0, 10);

/** Today's date in Asia/Kolkata as YYYY-MM-DD. */
export function todayIST(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export interface Calendar { startDate: string; slots: readonly string[]; weekdays?: readonly number[] }
export const DAILY: Calendar = { startDate: START_DATE, slots: SLOTS };
/** Every channel this repo owns. A weekday channel counts only its posting days (IST, 0 = Sunday). */
export const CALENDARS = {
  "chakra-puzzle": DAILY,
  "chakra-marathon": { startDate: "2026-11-11", slots: ["18:30"], weekdays: [1, 3, 5] },
} as const satisfies Record<string, Calendar>;
export type ChannelId = keyof typeof CALENDARS;

export function liveChannels(env: NodeJS.ProcessEnv = process.env): ChannelId[] {
  const requested = (env.LIVE_CHANNELS ?? "").split(",").map((id) => id.trim()).filter(Boolean);
  if (requested.length === 0) return ["chakra-puzzle"];
  const unique = [...new Set(requested)];
  const unknown = unique.filter((id) => !Object.prototype.hasOwnProperty.call(CALENDARS, id));
  if (unknown.length) throw new Error(`LIVE_CHANNELS contains unknown channel(s): ${unknown.join(", ")}`);
  return unique as ChannelId[];
}

export const isPostDay = (date: string, cal: Calendar = DAILY): boolean => !cal.weekdays || cal.weekdays.includes(new Date(`${date}T00:00:00Z`).getUTCDay());

export function dayNumber(date: string, cal: Calendar = DAILY): number {
  const d = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${cal.startDate}T00:00:00Z`)) / 86_400_000) + 1;
  if (d < 1) throw new Error(`${date} is before startDate ${cal.startDate}`);
  if (!cal.weekdays) return d;
  if (!isPostDay(date, cal)) throw new Error(`${date} is not a posting day`);
  let count = 0;
  for (let i = 0; i < d; i++) if (isPostDay(addDays(cal.startDate, i), cal)) count++;
  return count;
}

export function postNumber(date: string, slot: number, cal: Calendar = DAILY): number {
  if (!Number.isInteger(slot) || slot < 0 || slot >= cal.slots.length) throw new Error(`slot ${slot} out of range 0..${cal.slots.length - 1}`);
  return (dayNumber(date, cal) - 1) * cal.slots.length + slot + 1;
}

export function dateOfPost(n: number, cal: Calendar = DAILY): string {
  const day = Math.floor((n - 1) / cal.slots.length) + 1;
  if (!cal.weekdays) return addDays(cal.startDate, day - 1);
  let date = cal.startDate;
  for (let i = 0, count = 0; count < day; i++) { date = addDays(cal.startDate, i); if (isPostDay(date, cal)) count++; }
  return date;
}

export const slotOfPost = (n: number, cal: Calendar = DAILY): number => (n - 1) % cal.slots.length;

/** ISO timestamp for a date + "HH:MM" IST slot. */
export function slotTimeISO(date: string, hhmm: string): string {
  return new Date(`${date}T${hhmm}:00+05:30`).toISOString();
}

export interface Slot { n: number; date: string; slot: number; publishAt: string }

/** Slots from leadMinutes to leadMinutes + 60*hours min after `from` (top of the hour). */
export function dueSlots(from: number, hours = 1, leadMinutes = 30, cal: Calendar = DAILY): Slot[] {
  const out: Slot[] = [];
  for (const k of [-1, 0, 1]) {
    const date = todayIST(new Date(from + k * 86_400_000));
    if (date < cal.startDate || !isPostDay(date, cal)) continue;
    cal.slots.forEach((hhmm, slot) => {
      const publishAt = slotTimeISO(date, hhmm);
      const t = Date.parse(publishAt);
      if (t >= from + leadMinutes * 60_000 && t < from + (leadMinutes + hours * 60) * 60_000) out.push({ n: postNumber(date, slot, cal), date, slot, publishAt });
    });
  }
  return out;
}

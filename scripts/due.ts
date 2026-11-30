/** Prints the Actions matrix of slots due in the next window: npx tsx scripts/due.ts [--from ISO] [--hours 1]. */
import { dueSlots } from "../src/schedule";

const args = process.argv.slice(2);
const arg = (k: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
const from = arg("from") ? Date.parse(arg("from")!) : Math.floor(Date.now() / 3_600_000) * 3_600_000;
process.stdout.write(JSON.stringify({ include: dueSlots(from, Number(arg("hours") ?? 1)) }));

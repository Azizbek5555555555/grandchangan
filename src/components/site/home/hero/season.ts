import { RESTAURANT_TZ } from "@/lib/time";

/** Qor mavsumi — qish oylari (restoran vaqti bilan): dekabr, yanvar, fevral. Martdan qor o'zi yo'qoladi. */
const SNOW_MONTHS = [12, 1, 2];

export function isSnowSeason(d = new Date()): boolean {
  const m = Number(new Intl.DateTimeFormat("en-US", { timeZone: RESTAURANT_TZ, month: "numeric" }).format(d));
  return SNOW_MONTHS.includes(m);
}

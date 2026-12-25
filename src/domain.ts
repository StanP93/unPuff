import {
  addMonths,
  format,
  subDays,
  differenceInCalendarDays,
  parseISO,
  endOfMonth,
  isValid,
  subYears,
  subMonths,
} from "date-fns";
import { z } from "zod";
export const id = () => crypto.randomUUID(),
  date = (d = new Date()) => format(d, "yyyy-MM-dd"),
  time = (d = new Date()) => format(d, "yyyy-MM-dd'T'HH:mm"),
  month = (d = new Date()) => date(d).slice(0, 7),
  first = (m: string) => m + "-01",
  last = (m: string) => date(endOfMonth(parseISO(first(m))));
export type Range = [string, string];
export const span = ([a, b]: Range) =>
  differenceInCalendarDays(parseISO(b), parseISO(a)) + 1;
export function previous([a, b]: Range, mode: string): Range {
  const start = parseISO(a),
    end = parseISO(b);
  if (mode === "year")
    return [date(subYears(start, 1)), date(subYears(end, 1))];
  if (a.endsWith("-01") && a.slice(0, 7) === b.slice(0, 7)) {
    const m = month(subMonths(start, 1));
    return [
      first(m),
      b === last(a.slice(0, 7)) ? last(m) : date(subMonths(end, 1)),
    ];
  }
  return [date(subDays(start, span([a, b]))), date(subDays(start, 1))];
}
const natural = z.number().int().min(0).max(99999999999),
  limits = z.object({ count: natural.nullable(), cost: natural.nullable() });
const stamp = z
  .string()
  .refine(
    (v) =>
      /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v) &&
      isValid(parseISO(v)) &&
      time(parseISO(v)) === v &&
      v >= "1900",
  );
const session = z.object({
  id: z.uuid(),
  at: stamp,
  created: z.number(),
  updated: z.number(),
  qty: natural.min(1).max(999),
  cost: natural.nullable(),
  place: z.enum(["out", "home", "guest"]),
  venue: z.string(),
  minutes: natural.max(1440),
  reason: z.string(),
  note: z.string(),
});
export const currencies = [
  "BYN",
  "RUB",
  "EUR",
  "USD",
  "PLN",
  "UAH",
  "KZT",
  "TRY",
  "GEL",
] as const;
export const schema = z
  .object({
    version: z.literal(1),
    start: z.iso.date().refine((s) => s >= "1900-01-01" && s <= "9999-12-31"),
    sessions: z.array(session),
    venues: z.array(
      z.object({
        id: z.uuid(),
        name: z.string().trim().min(1),
        archived: z.boolean(),
      }),
    ),
    goals: z.record(z.string().regex(/^\d{4}-(0[1-9]|1[012])$/), limits),
    base: limits,
    theme: z.enum(["system", "dark", "light"]),
    currency: z.enum(currencies),
    hidden: z.boolean(),
    ready: z.boolean(),
    backup: z.number(),
    updated: z.number(),
  })
  .refine(
    (d) =>
      new Set(d.sessions.map((s) => s.id)).size === d.sessions.length &&
      new Set(d.venues.map((v) => v.id)).size === d.venues.length &&
      d.sessions.every(
        (s) => !s.venue || d.venues.some((v) => v.id === s.venue),
      ),
  );
export type Data = z.infer<typeof schema>;
export type Entry = z.infer<typeof session>;
export type Limits = Data["base"];
export const empty = (): Limits => ({ count: null, cost: null });
export const initial = (): Data => ({
  version: 1,
  start: date(),
  sessions: [],
  venues: [],
  base: empty(),
  goals: {},
  theme: "system",
  currency: "BYN",
  hidden: false,
  ready: false,
  updated: 0,
  backup: 0,
});
export const between = (a: Entry[], [from, to]: Range) =>
  a.filter((r) => r.at.slice(0, 10) >= from && r.at.slice(0, 10) <= to);
export const end = (r: Entry) => parseISO(r.at).getTime() + 60000 * r.minutes;
export function stats(a: Entry[]) {
  const sorted = [...a].sort((a, b) => a.at.localeCompare(b.at)),
    paid = a.filter((r) => r.cost !== null),
    sum = paid.reduce((n, r) => n + r.cost!, 0),
    count = a.reduce((n, r) => n + r.qty, 0);
  let prev = 0;
  const gaps: number[] = [];
  for (const r of sorted) {
    if (prev) gaps.push(Math.max(0, parseISO(r.at).getTime() - prev));
    prev = Math.max(prev, end(r));
  }
  return {
    count,
    visits: a.length,
    days: new Set(a.map((r) => r.at.slice(0, 10))).size,
    paid: paid.length,
    cost: paid.length === a.length ? sum : null,
    sum,
    avg: paid.length ? sum / paid.length : null,
    max: paid.reduce<number | null>((n, r) => Math.max(n || 0, r.cost!), null),
    unit: paid.length ? sum / paid.reduce((n, r) => n + r.qty, 0) : null,
    qty: a.length ? count / a.length : null,
    gap: gaps.length ? gaps.reduce((n, v) => n + v, 0) / gaps.length : null,
    longest: gaps.length ? Math.max(...gaps) : null,
    minutes: a.reduce((n, r) => n + r.minutes, 0),
    last: prev,
  };
}
export function baseline(d: Data, now: Date) {
  const firstFull = month(
    addMonths(parseISO(d.start), d.start.endsWith("-01") ? 0 : 1),
  );
  const m =
      d.sessions
        .map((s) => s.at.slice(0, 7))
        .filter((k) => k >= firstFull && k < month(now))
        .sort()[0] || firstFull,
    b = stats(between(d.sessions, [first(m), last(m)])),
    available = m < month(now) && b.visits > 0;
  return {
    m,
    count: d.base.count ?? (available ? b.count : null),
    cost: d.base.cost ?? (available ? b.cost : null),
  };
}
export function savings(d: Data, now: Date) {
  const b = baseline(d, now);
  if (b.cost === null) return null;
  let total = 0,
    n = 0;
  for (
    let m = b.m;
    m < month(now);
    m = month(addMonths(parseISO(first(m)), 1))
  ) {
    if (d.base.cost === null && m === b.m) continue;
    const s = stats(between(d.sessions, [first(m), last(m)]));
    if (s.cost !== null && s.visits) {
      total += b.cost - s.cost;
      n++;
    }
  }
  return n ? { total, n } : null;
}
export function forecast(a: Entry[], now: Date) {
  const s = stats(a),
    days = now.getDate();
  if (days < 7 || s.visits < 2) return null;
  return {
    count: Math.round((s.count / days) * endOfMonth(now).getDate()),
    cost: s.cost === null ? null : (s.cost / days) * endOfMonth(now).getDate(),
    year: s.cost === null ? null : (s.cost / days) * 365,
  };
}
export function goals(d: Data, m = month()) {
  return (
    d.goals[
      Object.keys(d.goals)
        .sort()
        .filter((k) => k <= m)
        .at(-1) || ""
    ] ?? empty()
  );
}
export function common(a: Entry[], k: "qty" | "cost" | "minutes") {
  const vals = a
    .map((r) => r[k])
    .filter((v): v is number => v !== null && (k !== "minutes" || v > 0));
  return vals.length < 2
    ? null
    : Math.round(vals.reduce((n, v) => n + v, 0) / vals.length);
}
export function legacy(input: unknown): Data {
  const old = z
    .object({
      rows: z.array(
        z.object({
          time: stamp,
          price: z.string(),
          minutes: z.string(),
          name: z.string(),
          note: z.string(),
          place: z.string(),
        }),
      ),
      currency: z.string(),
    })
    .parse(input);
  const d = initial();
  d.ready = true;
  d.currency =
    currencies[
      ["Br", "₽", "€", "$", "zł", "₴", "₸", "₺", "₾"].indexOf(old.currency)
    ] || "BYN";
  for (const r of old.rows) {
    let venue = d.venues.find((v) => v.name === r.name);
    if (r.name && !venue) {
      venue = { id: id(), name: r.name, archived: false };
      d.venues.push(venue);
    }
    d.sessions.push({
      id: id(),
      at: r.time,
      qty: 1,
      place:
        r.place === "Дома" ? "home" : r.place === "В гостях" ? "guest" : "out",
      venue: venue?.id || "",
      cost: r.price === "" ? null : Math.round(Number(r.price) * 100),
      minutes: Number(r.minutes),
      note: r.note,
      reason: "",
      created: Date.now(),
      updated: Date.now(),
    });
  }
  d.sessions.sort((a, b) => b.at.localeCompare(a.at));
  return schema.parse(d);
}

// null denotes a deliberately blank input. undefined is an invalid draft.
export function parseAmount(
  raw: string,
  integer = false,
): number | null | undefined {
  const value = raw.trim();
  if (!value) return null;
  if (!/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[.,]\d{0,2})?$/.test(value))
    return undefined;
  const digits = value.replace(/[ \u00a0\u202f]/g, "").replace(",", ".");
  if (integer) return /^\d{1,7}$/.test(digits) ? Number(digits) : undefined;
  return /^\d{1,9}(?:\.\d{0,2})?$/.test(digits)
    ? Math.round(Number(digits) * 100)
    : undefined;
}

import { describe, it, expect } from "vitest";
import {
  parseAmount,
  baseline,
  stats,
  initial,
  previous,
  goals,
  legacy,
  forecast,
  schema,
  common,
  between,
  savings,
  type Entry,
} from "./domain";
const row = (at: string, cost: number | null = 10000): Entry => ({
  at: at + "T20:00",
  place: "out",
  id: crypto.randomUUID(),
  qty: 2,
  minutes: 60,
  cost,
  venue: "",
  note: "",
  reason: "",
  updated: 1,
  created: 1,
});
describe("дневник", () => {
  it("различает ноль и пропуски", () => {
    const a = [
      row("2026-03-01"),
      row("2026-03-02", null),
      row("2026-03-03", 0),
    ];
    expect(stats(a)).toMatchObject({
      sum: 10000,
      cost: null,
      avg: 5000,
      paid: 2,
      unit: 2500,
      gap: 23 * 3600000,
    });
    expect(common(a, "cost")).toBe(5000);
    expect(forecast(a, new Date(2026, 2, 12))?.cost).toBeNull();
  });
  it("сравнивает равные части и полные месяцы", () => {
    expect(previous(["2024-03-01", "2024-03-22"], "prev")).toEqual([
      "2024-02-01",
      "2024-02-22",
    ]);
    expect(previous(["2024-03-01", "2024-03-31"], "prev")).toEqual([
      "2024-02-01",
      "2024-02-29",
    ]);
    expect(previous(["2025-01-03", "2025-01-06"], "prev")).toEqual([
      "2024-12-30",
      "2025-01-02",
    ]);
  });
  it("по отдельности выбирает базу и исключает неполные данные", () => {
    const d = initial();
    d.start = "2026-04-15";
    d.base.count = 10;
    d.sessions = [
      row("2026-04-16"),
      row("2026-05-10"),
      row("2026-06-01", 0),
      row("2026-07-01", null),
    ];
    expect(baseline(d, new Date(2026, 4, 30)).cost).toBeNull();
    expect(baseline(d, new Date(2026, 5, 1))).toMatchObject({
      cost: 10000,
      count: 10,
    });
    expect(savings(d, new Date(2026, 7, 1))).toEqual({ n: 1, total: 10000 });
    expect(between(d.sessions, ["2026-05-10", "2026-05-10"])).toHaveLength(1);
  });
  it("сохраняет историю лимитов", () => {
    const d = initial();
    d.goals = {
      "2025-11": { count: 3, cost: null },
      "2026-02": { count: 0, cost: 0 },
    };
    expect(goals(d, "2026-01").count).toBe(3);
    expect(goals(d, "2026-04").count).toBe(0);
  });
  it("мигрирует только реальные записи и проверяет формат копии", () => {
    const d = legacy({
      currency: "Br",
      rows: [
        {
          time: "2026-02-10T18:00",
          place: "В заведении",
          minutes: "45",
          name: "Тест",
          price: "12.01",
          note: "",
        },
      ],
    });
    expect(d.sessions[0].cost).toBe(1201);
    expect(
      schema.safeParse({ ...d, sessions: [...d.sessions, ...d.sessions] })
        .success,
    ).toBe(false);
  });
});
it("проверяет суммы с разделителями, нулём и пустым вводом", () => {
  for (const raw of ["1 200,50", "1\u00a0200.50", "1\u202f200,5"])
    expect(parseAmount(raw)).toBe(120050);
  expect(parseAmount("")).toBeNull();
  expect(parseAmount("0")).toBe(0);
  for (const raw of ["123,456", "12 34", "-50", "1.2.3", "руб"])
    expect(parseAmount(raw)).toBeUndefined();
  expect(parseAmount("1,5", true)).toBeUndefined();
});

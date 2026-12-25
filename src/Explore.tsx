import { tr, locale } from "./i18n";
import { useState } from "react";
import {
  addMonths,
  parseISO,
  eachDayOfInterval,
  subDays,
  startOfWeek,
  startOfYear,
  subMonths,
  format,
  addDays,
} from "date-fns";
import { scaleLinear } from "d3-scale";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  SlidersHorizontal,
} from "lucide-react";
import {
  baseline,
  between,
  date,
  first,
  last,
  month,
  previous,
  stats,
  span,
  forecast,
  type Entry,
  type Range,
} from "./domain";
import { useApp, set } from "./store";
import {
  expenses,
  coverage,
  label,
  Sheet,
  List,
  elapsed,
  places,
  reasons,
  week,
  money,
  number,
  name,
} from "./ui";
import { card } from "./files";
import { delta, insights } from "./Home";
const weekday = (r: Entry) => (parseISO(r.at).getDay() + 6) % 7;
const modes = {
  count: tr("Кальяны"),
  sum: tr("Расходы"),
  visits: tr("Посещения"),
};
const groups = {
  month: tr("Месяцы"),
  week: tr("Недели"),
  year: tr("Годы"),
  weekday: tr("Дни недели"),
  hour: tr("Время суток"),
  reason: tr("Причины"),
  place: tr("Места"),
  venue: tr("Заведения"),
};
const iso = (s: string) => /^\d{4}-\d\d-\d\d$/.test(s);
const valid = (r: Range) => r.every(iso) && r[0] <= r[1] && r[1] <= date();
function Dates({ r, on }: { r: Range; on: (v: Range) => void }) {
  return (
    <div className="two dates">
      {r.map((v, i) => (
        <label key={i}>
          {i ? tr("По") : tr("С")}
          <input
            type="date"
            aria-invalid={!valid(r)}
            min="1900-01-01"
            max={date()}
            value={v}
            onChange={(e) =>
              on(i ? [r[0], e.target.value] : [e.target.value, r[1]])
            }
          />
        </label>
      ))}
    </div>
  );
}
export function Explore({ history }: { history: boolean }) {
  const d = useApp((s) => s.d),
    now = new Date(),
    today = date(now);
  const [m, M] = useState(month()),
    [day, D] = useState(""),
    [cal, C] = useState(true),
    [q, Q] = useState(""),
    [filter, F] = useState(["", "", "", ""]);
  const [r, R] = useState<Range>([first(month()), today]),
    [custom, B] = useState<Range>(previous([first(month()), today], "prev")),
    [mode, Mode] = useState("prev");
  const [metric, T] = useState<keyof typeof modes>("count"),
    [group, G] = useState<keyof typeof groups>("weekday"),
    [detail, H] = useState<{ title: string; a: Entry[] } | null>(null);
  const [png, P] = useState(false),
    [hide, Hide] = useState(d.hidden),
    [tall, Tall] = useState(false);
  const ranges: Record<string, Range> = {
    [tr("Неделя")]: [date(subDays(now, 6)), today],
    current: [first(month()), today],
    [tr("3 месяца")]: [date(addDays(subMonths(now, 3), 1)), today],
    [tr("Год")]: [date(startOfYear(now)), today],
    [tr("Всё время")]: [d.sessions.at(-1)?.at.slice(0, 10) || today, today],
  };
  const opt: Record<string, string>[] = [
    places,
    Object.fromEntries(d.venues.map((v) => [v.id, v.name])),
    Object.fromEntries(week.map((k, i) => [String(i), k])),
    reasons,
  ];
  const filtered = d.sessions.filter(
    (e) =>
      [e.place, e.venue, String(weekday(e)), e.reason].every(
        (v, i) => !filter[i] || v === filter[i],
      ) &&
      (!history ||
        (name(d, e) + " " + e.note).toLowerCase().includes(q.toLowerCase())),
  );
  const filters = (
    <details>
      <summary>
        <SlidersHorizontal size={17} />
        {" " + tr("Фильтры") + " "}
        {filter.some(Boolean) && "· " + filter.filter(Boolean).length}
      </summary>
      <div className="two">
        {opt.map((o, i) => (
          <select
            key={i}
            aria-label={
              [tr("Место"), tr("Заведение"), tr("День"), tr("Причина")][i]
            }
            value={filter[i]}
            onChange={(e) =>
              F(filter.map((v, j) => (j === i ? e.target.value : v)))
            }
          >
            <option value="">
              {
                [
                  tr("Все места"),
                  tr("Все заведения"),
                  tr("Все дни"),
                  tr("Все причины"),
                ][i]
              }
            </option>
            {Object.entries(o).map(([v, k]) => (
              <option key={v} value={v}>
                {k}
              </option>
            ))}
          </select>
        ))}
      </div>
      <button className="link" onClick={() => F(["", "", "", ""])}>
        {tr("Сбросить фильтры")}
      </button>
    </details>
  );
  if (history) {
    const a = between(filtered, [first(m), last(m)]),
      totals = stats(a),
      days = eachDayOfInterval({
        start: parseISO(first(m)),
        end: parseISO(last(m)),
      });
    const move = (n: number) => {
      M(month(addMonths(parseISO(first(m)), n)));
      D("");
    };
    return (
      <div className="columns">
        <section>
          <div className="row">
            <h2 className="capitalize">
              {parseISO(first(m)).toLocaleString(locale, {
                month: "long",
                year: "numeric",
              })}
            </h2>
            <button
              aria-label={tr("Предыдущий месяц")}
              onClick={() => move(-1)}
            >
              <ChevronLeft />
            </button>
            <button
              aria-label={tr("Следующий месяц")}
              disabled={m >= month()}
              onClick={() => move(1)}
            >
              <ChevronRight />
            </button>
          </div>
          <div className="seg">
            <button aria-pressed={cal} onClick={() => C(true)}>
              {tr("Календарь")}
            </button>
            <button
              aria-pressed={!cal}
              onClick={() => {
                C(false);
                D("");
              }}
            >
              {tr("Список")}
            </button>
          </div>
          <div className="monthTotals">
            <div>
              <strong>{number(totals.days)}</strong>
              <small>{tr("Дней с кальяном")}</small>
            </div>
            <div>
              <strong>{number(totals.visits)}</strong>
              <small>{tr("Посещений")}</small>
            </div>
            <div>
              <strong>{number(totals.count)}</strong>
              <small>{tr("Кальянов")}</small>
            </div>
          </div>
          {cal && (
            <div className="calendar">
              {week.map((w) => (
                <small key={w}>{w}</small>
              ))}
              {days.map((v, i) => {
                const k = date(v),
                  n = stats(between(a, [k, k])).count;
                return (
                  <button
                    key={k}
                    style={{
                      gridColumnStart: i
                        ? undefined
                        : ((v.getDay() + 6) % 7) + 1,
                    }}
                    className={n ? "hit" : ""}
                    aria-label={
                      label(k, true) + " · " + tr("Кальянов") + " " + n
                    }
                    aria-pressed={day === k}
                    disabled={k > today}
                    onClick={() => D(day === k ? "" : k)}
                  >
                    {i + 1}
                    {n > 0 && (
                      <small>
                        {n}
                        {" " + tr("шт.")}
                      </small>
                    )}
                  </button>
                );
              })}
            </div>
          )}
          <input
            type="search"
            placeholder={tr("Заведение или заметка")}
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
          {filters}
        </section>
        <section>
          <h2>{day ? label(day, true) : tr("Записи за месяц")}</h2>
          {day && (
            <button className="link" onClick={() => set({ panel: "new", day })}>
              {tr("Добавить за этот день")}
            </button>
          )}
          <List a={day ? between(a, [day, day]) : a} />
        </section>
      </div>
    );
  }
  const cmp =
      mode === "custom" ? custom : valid(r) ? previous(r, mode) : custom,
    ok = valid(r) && valid(cmp);
  const a = between(filtered, r),
    b = between(filtered, cmp),
    s = stats(a),
    p = stats(b),
    base = baseline(d, now),
    f = forecast(between(filtered, ranges.current), now);
  const metricKey = d.hidden && metric === "sum" ? "count" : metric;
  function bucket(e: Entry) {
    const x = parseISO(e.at);
    switch (group) {
      case "week":
        return date(startOfWeek(x, { weekStartsOn: 1 }));
      case "year":
        return e.at.slice(0, 4);
      case "month":
        return e.at.slice(0, 7);
      case "weekday":
        return week[weekday(e)];
      case "hour":
        return [tr("Ночь"), tr("Утро"), tr("День"), tr("Вечер")][
          Math.floor(x.getHours() / 6)
        ];
      case "reason":
        return reasons[e.reason as keyof typeof reasons] || tr("Без причины");
      case "place":
        return places[e.place];
      case "venue":
        return name(d, e);
    }
  }
  const keys =
    group === "weekday"
      ? week
      : group === "hour"
        ? [tr("Ночь"), tr("Утро"), tr("День"), tr("Вечер")]
        : [...new Set(a.map(bucket))].sort();
  const bars = keys.map((k) => {
    const rows = a.filter((e) => bucket(e) === k);
    const totals = stats(rows);
    return { k, rows, totals, n: totals[metricKey] };
  });
  const width = scaleLinear()
    .domain([0, Math.max(1, ...bars.map((v) => v.n))])
    .range([0, 100]);
  const values = (x: typeof s, period: Range) => [
    x.count,
    x.visits,
    x.days,
    span(period) - x.days,
    x.qty === null ? "—" : number(x.qty),
    elapsed(x.gap),
    elapsed(x.longest),
    x.minutes ? elapsed(x.minutes * 60000) : "—",
    expenses(d, x) + (x.cost === null && x.paid ? " · " + coverage(x) : ""),
    money(d, x.avg),
    money(d, x.max),
    money(d, x.unit),
    x.paid + " / " + x.visits,
  ];
  const yr = eachDayOfInterval({ start: subDays(now, 364), end: now });
  const active = new Set(filtered.map((e) => e.at.slice(0, 10)));
  const reference = mode === "base" ? base : p;
  function rangeTitle([start, end]: Range) {
    return start === end
      ? label(end, true)
      : start.slice(0, 7) === end.slice(0, 7)
        ? Number(start.slice(8)) + "–" + label(end, true)
        : label(start, true) + " – " + label(end, true);
  }
  function compactRange([start, end]: Range) {
    if (start === end) return label(end);
    return (
      (start.slice(0, 7) === end.slice(0, 7)
        ? Number(start.slice(8))
        : label(start)) +
      "–" +
      label(end)
    );
  }
  function changeText(
    value: number | null,
    prior: number | null,
    cash: boolean,
  ) {
    if (value === null || prior === null) return tr("Нет данных для сравнения");
    if (prior !== 0) return delta(value, prior);
    if (!value) return tr("Без изменений");
    return (
      "+" +
      (cash ? money(d, value) : value + " " + tr("шт.")) +
      " · " +
      tr("было 0")
    );
  }
  return (
    <>
      <section className="analysisTop">
        <div className="row">
          <h2>{ok ? rangeTitle(r) : tr("Период")}</h2>
          <button
            aria-label={tr("Скачать карточку")}
            disabled={!ok}
            onClick={() => {
              Hide(d.hidden);
              P(true);
            }}
          >
            <Download />
          </button>
        </div>
        {ok && (
          <>
            <div className="compareSummary">
              <div>
                <span>{tr("Кальяны")}</span>
                <strong>{s.count}</strong>
                <small>
                  {mode !== "base" && !p.visits
                    ? tr("В прошлом периоде нет записей")
                    : changeText(s.count, reference.count, false)}
                </small>
              </div>
              {!d.hidden && (
                <div>
                  <span>{tr("Расходы")}</span>
                  <strong>{expenses(d, s)}</strong>
                  <small>
                    {!s.visits
                      ? tr("Нет посещений")
                      : s.cost === null
                        ? coverage(s)
                        : mode !== "base" && !p.visits
                          ? tr("Нет данных для сравнения")
                          : mode !== "base" && p.cost === null
                            ? tr("Указаны не все суммы")
                            : changeText(s.cost, reference.cost, true)}
                  </small>
                </div>
              )}
            </div>
            <div className="reference">
              <small>
                {mode === "base" ? tr("Обычный месяц") : rangeTitle(cmp)}
              </small>
              <b>
                {mode !== "base" && !p.visits ? (
                  tr("Нет записей")
                ) : (
                  <>
                    {reference.count ?? "—"} {tr("шт.")}
                    {!d.hidden &&
                      " · " +
                        (mode === "base"
                          ? money(d, base.cost)
                          : expenses(d, p))}
                  </>
                )}
              </b>
              {!d.hidden && mode !== "base" && p.cost === null && (
                <small>{coverage(p)}</small>
              )}
            </div>
            {mode === "base" && (
              <p>
                {tr(
                  "За период и в среднем за полный месяц до начала наблюдений. База относится ко всем посещениям.",
                )}
              </p>
            )}
          </>
        )}
        <details className="rangePicker">
          <summary>{tr("Период и сравнение")}</summary>
          <div className="chips">
            {Object.entries(ranges).map(([k, v]) => (
              <button
                key={k}
                className="chip"
                aria-pressed={String(v) === String(r)}
                onClick={() => R(v)}
              >
                {k === "current" ? tr("Месяц") : k}
              </button>
            ))}
          </div>
          <Dates r={r} on={R} />
          <label>
            {tr("Сравнить")}
            <select value={mode} onChange={(e) => Mode(e.target.value)}>
              <option value="prev">{tr("Предыдущий период")}</option>
              <option value="year">{tr("Год назад")}</option>
              <option value="custom">{tr("Свой период")}</option>
              <option value="base">{tr("Обычный месяц")}</option>
            </select>
          </label>
          {mode === "custom" ? (
            <Dates r={custom} on={B} />
          ) : mode !== "base" && ok ? (
            <small>
              {label(cmp[0], true)} — {label(cmp[1], true)}
            </small>
          ) : null}
        </details>
        {filters}
      </section>
      {!ok ? (
        <p>
          {!valid(r)
            ? tr("Проверьте даты выбранного периода.")
            : tr("Проверьте даты периода сравнения.")}
        </p>
      ) : (
        <>
          <div className="columns">
            <section>
              <h2>
                {mode === "base" ? tr("Данные за период") : tr("Сравнение")}
              </h2>
              {mode !== "base" && (
                <>
                  <table>
                    <thead>
                      <tr>
                        <th>{tr("Показатель")}</th>
                        <th>{compactRange(r)}</th>
                        <th>{compactRange(cmp)}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        tr("Кальяны"),
                        tr("Посещения"),
                        tr("Дней с кальяном"),
                        tr("Дней без записей"),
                        tr("Шт. за визит"),
                        tr("Перерыв"),
                        tr("Макс. перерыв"),
                        tr("Время"),
                        tr("Расходы"),
                        tr("Средний чек"),
                        tr("Макс. чек"),
                        tr("Цена за шт."),
                        tr("Чеки"),
                      ]
                        .slice(0, d.hidden ? 8 : 13)
                        .map((v, i) => (
                          <tr key={v}>
                            <td>{v}</td>
                            <td>{values(s, r)[i]}</td>
                            <td>{values(p, cmp)[i]}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                  <small>
                    {tr(
                      "Чеки учитываются только при указанной сумме. Дни без записей считаются в рамках фильтров.",
                    )}
                  </small>
                </>
              )}
              <button
                className="link"
                onClick={() => H({ title: tr("Записи за период"), a })}
              >
                {tr("Посмотреть записи") + " "}
                <ChevronRight />
              </button>
            </section>
            <section>
              <h2>{tr("Распределение")}</h2>
              <div className="two">
                <select
                  aria-label={tr("Группировка")}
                  value={group}
                  onChange={(e) => G(e.target.value as typeof group)}
                >
                  {Object.entries(groups).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
                <select
                  aria-label={tr("Показатель")}
                  value={metricKey}
                  onChange={(e) => T(e.target.value as typeof metric)}
                >
                  {Object.entries(modes)
                    .filter(([k]) => !d.hidden || k !== "sum")
                    .map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                </select>
              </div>
              {!a.length ? (
                <p>{tr("Нет записей за этот период.")}</p>
              ) : (
                bars.map((v) => (
                  <button
                    key={v.k}
                    className="bar"
                    onClick={() => H({ title: v.k, a: v.rows })}
                  >
                    <span>{v.k}</span>
                    <i>
                      <em style={{ width: width(v.n) + "%" }} />
                    </i>
                    <b>
                      {metricKey === "sum"
                        ? expenses(d, v.totals) +
                          (v.totals.cost === null && v.totals.paid
                            ? " · " + coverage(v.totals)
                            : "")
                        : v.n}
                    </b>
                  </button>
                ))
              )}
            </section>
          </div>
          <section>
            <h2>{tr("Наблюдения")}</h2>
            {mode !== "base" &&
              span(r) === span(cmp) &&
              insights(s, p, d).map((t) => <p key={t}>{t}</p>)}
            {s.visits >= 3 ? (
              <p>
                {tr("В выходные ·") + " "}
                {Math.round(
                  (a.filter((e) => weekday(e) > 4).length / s.visits) * 100,
                )}
                {tr("% посещений.")}
              </p>
            ) : (
              <p>
                {tr("Первые выводы появятся после трёх посещений за период.")}
              </p>
            )}
            {f &&
              f.year !== null &&
              !d.hidden &&
              String(r) === String(ranges.current) && (
                <p>
                  {tr("При нынешнем темпе за 365 дней · около") + " "}
                  {money(d, Math.round(f.year / 100) * 100)}
                  {tr(". Оценка по дням текущего месяца.")}
                </p>
              )}
          </section>
          <section>
            <div className="row">
              <h2>{tr("Заведения")}</h2>
              <button className="link" onClick={() => set({ panel: "venues" })}>
                {tr("Все")}
              </button>
            </div>
            {d.venues.map((v) => {
              const x = stats(a.filter((r) => r.venue === v.id));
              return x.visits ? (
                <button
                  className="line"
                  key={v.id}
                  onClick={() => set({ panel: "venue", venue: v.id })}
                >
                  {v.name}
                  <small>
                    {x.visits}
                    {" " + tr("посещ. ·") + " "}
                    {expenses(d, x) +
                      (x.cost === null && x.paid ? " · " + coverage(x) : "")}
                  </small>
                </button>
              ) : null;
            })}
            {!a.some((e) => e.venue) && (
              <p>
                {tr(
                  "Укажите заведение в записи, чтобы увидеть его статистику.",
                )}
              </p>
            )}
          </section>
          <section>
            <h2>{tr("Последние 365 дней")}</h2>
            <p>{tr("Отмечены дни с записями по текущим фильтрам.")}</p>
            <div className="heat">
              {yr.map((v) => {
                const k = date(v);
                return (
                  <button
                    key={k}
                    aria-label={label(k, true)}
                    title={label(k, true)}
                    className={active.has(k) ? "filled" : ""}
                    onClick={() =>
                      H({ title: label(k, true), a: between(filtered, [k, k]) })
                    }
                  />
                );
              })}
            </div>
          </section>
        </>
      )}
      {png && (
        <SheetLocal title={tr("Карточка за период")} close={() => P(false)}>
          <p>
            {label(r[0], true)} — {label(r[1], true)}
          </p>
          <label>
            <input
              type="checkbox"
              checked={hide}
              onChange={(e) => Hide(e.target.checked)}
            />
            {" " + tr("Скрыть суммы")}
          </label>
          <label>
            <input
              type="checkbox"
              checked={tall}
              onChange={(e) => Tall(e.target.checked)}
            />
            {" " + tr("Вертикальная карточка")}
          </label>
          <button
            className="primary"
            onClick={() =>
              card(
                d,
                a,
                r,
                hide,
                tall,
                filter
                  .map((k, i) => opt[i][k])
                  .filter(Boolean)
                  .join(" · "),
              )
            }
          >
            {tr("Скачать PNG")}
          </button>
        </SheetLocal>
      )}
      {detail && (
        <SheetLocal title={detail.title} close={() => H(null)}>
          <List a={detail.a} />
        </SheetLocal>
      )}
    </>
  );
}
import * as Dialog from "@radix-ui/react-dialog";
function SheetLocal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  return (
    <Dialog.Root open onOpenChange={(v) => !v && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="shade" />
        <Dialog.Content className="sheet" aria-describedby={undefined}>
          <div className="row">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close>{tr("Закрыть")}</Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

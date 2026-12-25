import { tr, locale } from "./i18n";
import { useState } from "react";
import { ArrowRight, ChevronRight } from "lucide-react";
import { differenceInCalendarDays, parseISO } from "date-fns";
import {
  date,
  month,
  first,
  last,
  stats,
  baseline,
  between,
  goals,
  previous,
  forecast,
  savings,
  empty,
  type Data,
  type Range,
} from "./domain";
import { save, set, useApp } from "./store";
import { expenses, coverage, List, number, money, elapsed, Fields } from "./ui";
export function Landscape() {
  return (
    <svg
      className="scene"
      viewBox="0 0 600 300"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="var(--sky)" />
          <stop offset="1" stopColor="var(--mist)" />
        </linearGradient>
        <linearGradient id="fade" x2="0" y2="1">
          <stop stopColor="var(--ridge)" />
          <stop offset="1" stopColor="var(--mist)" />
        </linearGradient>
      </defs>
      <path fill="url(#sky)" d="M0 0H600V300H0z" />
      <circle fill="var(--sun)" cx="403" cy="193" r="44" />
      <path
        fill="url(#fade)"
        opacity=".55"
        d="M0 154Q42 150 85 175T160 184Q210 175 290 207Q315 215 362 199T447 192Q500 173 540 173L600 148V300H0Z"
      />
      <path
        fill="url(#fade)"
        d="M0 180Q70 200 118 201T226 225Q278 245 369 214Q421 203 485 202T600 169V300H0Z"
      />
      <path
        fill="var(--ridge)"
        opacity=".66"
        d="M0 220Q92 198 220 245T404 254Q469 230 521 230T600 207V300H0Z"
      />
      <path
        fill="var(--near)"
        d="M0 222Q63 231 105 249Q135 263 215 259T414 291L600 252V300H0Z"
      />
      <path
        fill="var(--front)"
        d="M600 227Q544 243 522 260T361 281Q320 282 255 300H600Z"
      />
      <path
        d="M153 165q6 0 9 5q2-6 10-7m8-11q5-1 8 3q2-5 7-5m-68 1q4 0 6 3q1-4 5-4"
        stroke="var(--near)"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}
export const delta = (x: number | null, y: number | null) =>
  x === null || !y
    ? "—"
    : (x > y ? "+" : "") + Math.round(((x - y) * 100) / y) + "%";
export function insights(
  a: ReturnType<typeof stats>,
  b: ReturnType<typeof stats>,
  d: Data,
) {
  let out: string[] = [];
  if (a.visits >= 3 && b.visits >= 3) {
    if (a.visits < b.visits && a.count >= b.count)
      out.push(
        tr(
          "Посещений стало меньше, а количество кальянов за период не снизилось.",
        ),
      );
    if (a.gap && b.gap && Math.abs(a.gap / b.gap - 1) > 0.15)
      out.push(
        tr("Средний перерыв") +
          " " +
          (a.gap > b.gap ? tr("вырос") : tr("сократился")) +
          " " +
          tr("с") +
          " " +
          elapsed(b.gap) +
          " " +
          tr("до") +
          " " +
          elapsed(a.gap) +
          ".",
      );
    if (
      !d.hidden &&
      a.paid >= 5 &&
      b.paid >= 5 &&
      a.avg !== null &&
      b.avg &&
      Math.abs(a.avg / b.avg - 1) > 0.15
    )
      out.push(
        tr("Средний чек изменился с") +
          " " +
          money(d, b.avg) +
          " " +
          tr("до") +
          " " +
          money(d, a.avg) +
          " (" +
          delta(a.avg, b.avg) +
          ").",
      );
  }
  if (a.visits >= 3)
    out.push(
      tr("За выбранный период на одно посещение приходится") +
        " " +
        number(a.qty!) +
        " " +
        tr("шт. в среднем."),
    );
  return out;
}
export function Home({ now }: { now: Date }) {
  const { d } = useApp(),
    m = month(now),
    range: Range = [first(m), date(now)],
    a = between(d.sessions, range),
    s = stats(a),
    all = stats(d.sessions),
    pr = previous(range, "prev"),
    b = stats(between(d.sessions, pr)),
    g = goals(d),
    f = forecast(a, now),
    base = baseline(d, now),
    saved = savings(d, now);
  const gap = +now - all.last,
    tips = insights(s, b, d);
  return (
    <>
      <div className="overview">
        <div className="hero" id="timer">
          <Landscape />
          <div className="skytext">
            <p>
              {all.last ? tr("С последнего кальяна") : tr("Дневник кальянов")}
            </p>
            <h1>{all.last ? elapsed(gap) : tr("Начните с записи")}</h1>
            <small>
              {all.last
                ? all.gap !== null
                  ? tr("Средний перерыв ·") + " " + elapsed(all.gap)
                  : tr("Средний перерыв появится после второй записи")
                : tr("Нажмите + внизу, чтобы добавить посещение")}
            </small>
          </div>
        </div>
        <section id="limits">
          <div className="row">
            <h2 className="capitalize">
              {now.toLocaleString(locale, { month: "long" })}
            </h2>
            <button className="link" onClick={() => set({ panel: "goals" })}>
              {tr("Лимиты") + " "}
              <ChevronRight size={16} />
            </button>
          </div>
          {(["count", "cost"] as const).map((k) => {
            const cash = k === "cost",
              v = cash ? s.sum : s.count,
              limit = g[k],
              fmt = (n: number) => (cash ? money(d, n) : number(n));
            return (
              <div key={k} className="meter">
                <div className="row">
                  <span>{cash ? tr("Расходы") : tr("Кальяны")}</span>
                  <b>
                    {cash ? expenses(d, s) : fmt(v)}
                    {limit !== null && <small> / {fmt(limit)}</small>}
                  </b>
                </div>
                {limit !== null && !(cash && (d.hidden || s.cost === null)) && (
                  <progress max={limit || 1} value={v} />
                )}
                <small>
                  {cash && d.hidden
                    ? tr("Суммы скрыты")
                    : cash && s.cost === null
                      ? coverage(s)
                      : limit !== null && v > limit
                        ? tr("Сверх лимита ·") + " " + fmt(v - limit)
                        : b.visits && b[k]
                          ? delta(s[k], b[k]) +
                            " " +
                            tr("к") +
                            " " +
                            Number(pr[0].slice(8)) +
                            "–" +
                            Number(pr[1].slice(8)) +
                            " " +
                            parseISO(pr[0]).toLocaleString(locale, {
                              month: "short",
                            })
                          : limit === null
                            ? tr("Лимит не задан")
                            : tr("Осталось ·") + " " + fmt(limit - v)}
                </small>
              </div>
            );
          })}
        </section>
      </div>
      <div className="columns">
        <section id="tips">
          <div className="row">
            <h2>{tr("Наблюдения")}</h2>
          </div>
          {all.longest !== null && (
            <p>
              {tr("Самый длинный завершённый перерыв ·") + " "}
              {elapsed(all.longest)}
            </p>
          )}
          {f && (
            <p>
              {tr("При текущем темпе к концу месяца ожидается около") + " "}
              {f.count}
              {" " + tr("шт.")}
              {!d.hidden && f.cost !== null
                ? " " + tr("и") + " " + money(d, Math.round(f.cost / 100) * 100)
                : ""}
            </p>
          )}
          {tips.slice(0, 2).map((t) => (
            <p key={t}>{t}</p>
          ))}
          {!tips.length && (
            <p>
              {3 - a.length > 0
                ? tr("Первые выводы появятся после трёх посещений. Сейчас") +
                  " " +
                  a.length +
                  " " +
                  tr("из 3")
                : tr("Добавляйте посещения для сравнения.")}
            </p>
          )}
          {saved && !d.hidden && (
            <p>
              {saved.total >= 0
                ? tr("Возможная экономия")
                : tr("Сверх обычных расходов")}
              {" " + tr("за полные месяцы (")}
              {saved.n}) · {money(d, Math.abs(saved.total))}
            </p>
          )}
          {base.count !== null && (
            <small>
              {tr("Обычно за месяц ·") + " "}
              {base.count}
              {" " + tr("шт.") + " "}
              {f && base.count
                ? " " + tr("· прогноз") + " " + delta(f.count, base.count)
                : ""}
            </small>
          )}
          {base.cost !== null && !d.hidden && (
            <p>
              {tr("Обычные расходы ·") + " "}
              {money(d, base.cost)}
              {f?.cost != null && base.cost > 0
                ? " " + tr("· прогноз") + " " + delta(f.cost, base.cost)
                : ""}
            </p>
          )}
        </section>
        <section>
          <div className="row">
            <h2>{tr("Последние записи")}</h2>
            <button className="link" onClick={() => set({ page: 1 })}>
              {tr("Все") + " "}
              <ArrowRight size={16} />
            </button>
          </div>
          <List a={d.sessions.slice(0, 3)} />
        </section>
      </div>
    </>
  );
}
export function Intro() {
  const d = useApp((s) => s.d),
    [step, next] = useState(0),
    [base, B] = useState(empty),
    [g, G] = useState(empty);
  const finish = (tour: number) =>
    save(
      { ready: true, base, goals: { [month()]: g }, start: date() },
      { tour },
    );
  return (
    <div className="intro">
      <div className="hero">
        <Landscape />
        <div className="skytext">
          <h1>
            {
              [
                tr("Ваш обычный месяц"),
                tr("В пересчёте на год"),
                tr("Месячные лимиты"),
              ][step]
            }
          </h1>
          <p>
            {
              [
                tr("Можно указать примерные значения"),
                tr("Если привычки останутся прежними"),
                tr("Можно изменить в любой момент"),
              ][step]
            }
          </p>
        </div>
      </div>
      <section>
        <div className="row">
          <small>
            {tr("Шаг") + " "}
            {step + 1}
            {" " + tr("из 3")}
          </small>
          <button className="link" onClick={() => finish(-1)}>
            {tr("Пропустить всё")}
          </button>
        </div>
        {step === 0 ? (
          <>
            <Fields v={base} change={B} />
            <p>
              {tr(
                "Пустые поля заполним по первому полному месяцу с записями. Для расходов нужны все чеки.",
              )}
            </p>
          </>
        ) : step === 1 ? (
          <>
            <div className="annual">
              {base.count !== null && (
                <div>
                  <small>{tr("Кальянов за год")}</small>
                  <h2>{number(base.count * 12)}</h2>
                </div>
              )}
              {base.cost !== null && (
                <div>
                  <small>{tr("Расходы за год")}</small>
                  <h2>{money(d, base.cost * 12)}</h2>
                </div>
              )}
            </div>
            <p>
              {tr(
                "Это оценка на основе ваших ответов. Фактические расходы появятся после первой записи.",
              )}
            </p>
          </>
        ) : (
          <>
            <Fields v={g} change={G} />
            <p>
              {tr(
                "Оба лимита необязательны. Оставьте поле пустым, если не хотите следить за этим показателем.",
              )}
            </p>
          </>
        )}
        <button
          className="primary"
          onClick={(e) => {
            const invalid = e.currentTarget
              .closest("section")
              ?.querySelector<HTMLInputElement>("input:invalid");
            if (invalid) {
              invalid.reportValidity();
              return;
            }
            return step === 2
              ? finish(0)
              : next(
                  step === 0 && base.count === null && base.cost === null
                    ? 2
                    : step + 1,
                );
          }}
        >
          {step === 2 ? tr("Открыть дневник") : tr("Продолжить")} <ArrowRight />
        </button>
        {step > 0 && (
          <button
            onClick={() =>
              next(
                step === 2 && base.count === null && base.cost === null
                  ? 0
                  : step - 1,
              )
            }
          >
            {tr("Назад")}
          </button>
        )}
      </section>
    </div>
  );
}

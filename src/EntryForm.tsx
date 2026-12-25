import { tr, locale } from "./i18n";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { parseISO, subDays } from "date-fns";
import { common, date, id, time, type Entry } from "./domain";
import { close, notify, save, set, useApp } from "./store";
import { Amount, Sheet, money, places, reasons } from "./ui";
export const draftKey = "unPuff.draft";
type Draft = Entry & { name: string };
export function EntryForm() {
  const { d, edit, day, panel } = useApp();
  const editing = panel === "edit",
    draft = panel === "new" && !day;
  function fresh(): Draft {
    const now = Date.now();
    return edit
      ? {
          ...edit,
          id: editing ? edit.id : id(),
          created: editing ? edit.created : now,
          name: d.venues.find((v) => v.id === edit.venue)?.name || "",
        }
      : {
          id: id(),
          at: day && day !== date() ? day + "T20:00" : time(),
          created: now,
          updated: now,
          qty: 1,
          cost: null,
          minutes: 0,
          reason: "",
          note: "",
          place: d.sessions[0]?.place || "out",
          venue: "",
          name: "",
        };
  }
  const [restored, restore] = useState(() =>
    draft ? localStorage.getItem(draftKey) : null,
  );
  const [r, update] = useState<Draft>(() =>
    restored ? JSON.parse(restored) : fresh(),
  );
  function change(v: Partial<Draft>) {
    const next = { ...r, ...v };
    update(next);
    if (draft) localStorage.setItem(draftKey, JSON.stringify(next));
  }
  const venue = d.venues.find(
    (v) => v.name.toLowerCase() === r.name.trim().toLowerCase(),
  );
  const recent = Array.from(
    new Set([...d.sessions.map((v) => v.venue), ...d.venues.map((v) => v.id)]),
  )
    .map((k) => d.venues.find((v) => v.id === k))
    .filter((v) => v && !v.archived);
  const a = d.sessions.filter((s) => s.venue === venue?.id),
    qty = common(a, "qty"),
    cost = common(a, "cost"),
    mins = common(a, "minutes");
  const [seq, refresh] = useState(0);
  async function submit(del = false) {
    if (del && !confirm(tr("Удалить эту запись?"))) return;
    if (
      !del &&
      d.sessions.some(
        (s) =>
          s.id !== r.id &&
          s.qty === r.qty &&
          s.cost === r.cost &&
          Math.abs(+parseISO(s.at) - +parseISO(r.at)) < 3600000,
      ) &&
      !confirm(tr("За этот час уже есть похожая запись. Всё равно сохранить?"))
    )
      return;
    const v =
      r.place === "out" && r.name.trim()
        ? venue || { name: r.name.trim(), id: id(), archived: false }
        : null;
    const venues = !del && v && !venue ? [...d.venues, v] : d.venues;
    const entry = { ...r, venue: v?.id || "", updated: Date.now() };
    const rest = d.sessions.filter((s) => s.id !== r.id);
    if (
      await save(
        {
          venues,
          sessions: del
            ? rest
            : [...rest, entry].sort((a, b) => b.at.localeCompare(a.at)),
        },
        { panel: "", edit: undefined, day: undefined },
      )
    ) {
      if (draft) localStorage.removeItem(draftKey);
      notify(del ? tr("Запись удалена") : tr("Запись сохранена"), () => {
        void save({ sessions: d.sessions, venues: d.venues });
      });
    }
  }
  return (
    <Sheet title={editing ? tr("Изменить запись") : tr("Новая запись")}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        {restored && (
          <div className="draftNote">
            <small>{tr("Восстановлен черновик")}</small>
            <button
              className="link"
              type="button"
              onClick={() => {
                localStorage.removeItem(draftKey);
                restore(null);
                update(fresh());
                refresh(seq + 1);
              }}
            >
              {tr("Начать заново")}
            </button>
          </div>
        )}
        {new Date().getHours() < 4 && !editing && (
          <button
            type="button"
            className="chip"
            onClick={() =>
              change({ at: date(subDays(new Date(), 1)) + "T22:00" })
            }
          >
            {tr("Вчера вечером")}
          </button>
        )}
        <label>
          {tr("Начало посещения")}
          <input
            type="datetime-local"
            value={r.at}
            required
            min="1900-01-01T00:00"
            max={time()}
            onChange={(e) => change({ at: e.target.value })}
          />
        </label>
        <div className="seg">
          {(Object.keys(places) as Entry["place"][]).map((k) => (
            <button
              type="button"
              key={k}
              aria-pressed={r.place === k}
              onClick={() => change({ place: k })}
            >
              {places[k]}
            </button>
          ))}
        </div>
        {r.place === "out" && (
          <>
            <input
              aria-label={tr("Название заведения")}
              placeholder={tr("Название заведения")}
              list="venues"
              value={r.name}
              onChange={(e) => change({ name: e.target.value })}
            />
            <datalist id="venues">
              {recent.map((v) => (
                <option key={v!.id}>{v!.name}</option>
              ))}
            </datalist>
            <div className="chips">
              {recent.slice(0, 3).map((v) => (
                <button
                  type="button"
                  className="chip"
                  key={v!.id}
                  onClick={() => change({ name: v!.name })}
                >
                  {v!.name}
                </button>
              ))}
            </div>
            {a.length > 1 && (
              <div className="chips">
                <small>{tr("Обычно здесь")}</small>
                <button
                  type="button"
                  className="chip"
                  onClick={() => change({ qty: qty! })}
                >
                  {qty}
                  {" " + tr("шт.")}
                </button>
                {cost !== null && !d.hidden && (
                  <button
                    type="button"
                    className="chip"
                    onClick={() => {
                      change({ cost });
                      refresh(seq + 1);
                    }}
                  >
                    {money(d, cost)}
                  </button>
                )}
                {mins !== null && (
                  <button
                    type="button"
                    className="chip"
                    onClick={() => change({ minutes: mins })}
                  >
                    {mins}
                    {" " + tr("мин")}
                  </button>
                )}
              </div>
            )}
          </>
        )}
        <div className="row">
          {tr("Кальяны")}
          <div className="step">
            <button
              type="button"
              aria-label={tr("Меньше")}
              disabled={r.qty === 1}
              onClick={() => change({ qty: r.qty - 1 })}
            >
              <Minus />
            </button>
            {r.qty}
            <button
              type="button"
              aria-label={tr("Больше")}
              disabled={r.qty >= 999}
              onClick={() => change({ qty: r.qty + 1 })}
            >
              <Plus />
            </button>
          </div>
        </div>
        <Amount
          key={seq}
          label={tr("Общий чек,") + " " + d.currency}
          value={r.cost}
          onChange={(cost) => change({ cost })}
        />
        <small className="checkHint">
          {tr("Не платили — 0. Не знаете сумму — оставьте пустым.")}
        </small>
        <details>
          <summary>
            {tr("Дополнительно") + " "}
            {r.minutes ? "· " + r.minutes + " " + tr("мин") : ""}
          </summary>
          <label>
            {tr("Длительность, мин")}
            <input
              type="number"
              min={0}
              max={1440}
              inputMode="numeric"
              value={r.minutes || ""}
              onChange={(e) => change({ minutes: +e.target.value })}
            />
          </label>
          <small>{tr("Причина")}</small>
          <div className="chips">
            {Object.entries(reasons).map(([k, v]) => (
              <button
                type="button"
                className="chip"
                key={k}
                aria-pressed={r.reason === k}
                onClick={() => change({ reason: r.reason === k ? "" : k })}
              >
                {v}
              </button>
            ))}
          </div>
          <label>
            {tr("Заметка")}
            <textarea
              value={r.note}
              onChange={(e) => change({ note: e.target.value })}
            />
          </label>

          {draft && (
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem(draftKey);
                close();
              }}
            >
              {tr("Сбросить черновик")}
            </button>
          )}
        </details>
        {editing && (
          <button type="button" className="danger" onClick={() => submit(true)}>
            {tr("Удалить запись")}
          </button>
        )}
        <div className="saveRow">
          <button className="primary">{tr("Сохранить")}</button>
        </div>
      </form>
    </Sheet>
  );
}

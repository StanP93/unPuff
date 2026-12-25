import { tr, locale } from "./i18n";
import { useId, useState, type ReactNode } from "react";
import { parseISO } from "date-fns";
import * as Dialog from "@radix-ui/react-dialog";
import { X, Copy, ChevronRight, House, Armchair, Users } from "lucide-react";
import { close, set, useApp } from "./store";
import {
  parseAmount,
  stats,
  time,
  type Data,
  type Entry,
  type Limits,
} from "./domain";
export const places = {
  out: tr("Заведение"),
  home: tr("Дома"),
  guest: tr("В гостях"),
};
export const reasons = {
  friends: tr("Встреча с друзьями"),
  date: tr("Вдвоём"),
  stress: tr("Стресс"),
  bored: tr("От скуки"),
  routine: tr("Привычка"),
  event: tr("Особый повод"),
};
export const week = [
  tr("Пн"),
  tr("Вт"),
  tr("Ср"),
  tr("Чт"),
  tr("Пт"),
  tr("Сб"),
  tr("Вс"),
];
export const number = (n: number) =>
  n.toLocaleString(locale, { maximumFractionDigits: 2 });
export const money = (d: Data, n: number | null, hidden = d.hidden) =>
  hidden ? "••••" : n === null ? "—" : number(n / 100) + " " + d.currency;
type Totals = ReturnType<typeof stats>;
export function expenses(d: Data, s: Totals, hidden = d.hidden) {
  if (hidden) return money(d, null, true);
  if (!s.visits) return "—";
  if (!s.paid) return tr("Нет суммы");
  return money(d, s.sum, false);
}
export const coverage = (s: Totals) =>
  tr("По чекам") + " · " + s.paid + " " + tr("из") + " " + s.visits;
export function elapsed(ms: number | null) {
  if (ms === null) return "—";
  let min = Math.max(0, Math.floor(ms / 60000)),
    h = Math.floor(min / 60);
  return h >= 24
    ? Math.floor(h / 24) + " " + tr("дн.") + " " + (h % 24) + " " + tr("ч")
    : h
      ? h + " " + tr("ч") + " " + (min % 60) + " " + tr("мин")
      : min + " " + tr("мин");
}
export const label = (s: string, long = false) =>
  parseISO(s).toLocaleDateString(locale, {
    day: "numeric",
    month: long ? "long" : "short",
    year: long ? "numeric" : undefined,
  });
export const name = (d: Data, r: Entry) =>
  d.venues.find((v) => v.id === r.venue)?.name || places[r.place];
export function Sheet({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open onOpenChange={(v) => !v && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="shade" />
        <Dialog.Content
          aria-describedby={undefined}
          className="sheet"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <div className="row sheethead">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close aria-label={tr("Закрыть")}>
              <X />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function Amount({
  label,
  value,
  onChange,
  integer = false,
}: {
  label: string;
  value: number | null;
  onChange: (n: number | null) => void;
  integer?: boolean;
}) {
  const [raw, setRaw] = useState(
    value === null ? "" : String(integer ? value : value / 100),
  );
  const errorId = useId();
  const invalid = parseAmount(raw, integer) === undefined;
  const error = integer
    ? tr("Введите целое число до 7 цифр.")
    : tr(
        "Проверьте сумму. Пример — 1 200,50. Допустимо до 9 цифр перед запятой.",
      );
  return (
    <div className="amount">
      <label>
        {label}
        <input
          inputMode={integer ? "numeric" : "decimal"}
          value={raw}
          placeholder="—"
          aria-invalid={invalid}
          onInvalid={(e) => {
            e.preventDefault();
            e.currentTarget.focus({ preventScroll: true });
            e.currentTarget.scrollIntoView({ block: "center" });
          }}
          aria-describedby={invalid ? errorId : undefined}
          onChange={(e) => {
            const next = e.currentTarget.value;
            const parsed = parseAmount(next, integer);
            setRaw(next);
            e.currentTarget.setCustomValidity(
              parsed === undefined ? error : "",
            );
            if (parsed !== undefined) onChange(parsed);
          }}
        />
      </label>
      {invalid && (
        <small role="alert" id={errorId} className="danger">
          {error}
        </small>
      )}
    </div>
  );
}
export function Fields({
  v,
  change,
}: {
  v: Limits;
  change: (v: Limits) => void;
}) {
  const d = useApp((s) => s.d);
  return (
    <div className="two">
      <Amount
        integer
        label={tr("Кальянов")}
        value={v.count}
        onChange={(count) => change({ ...v, count })}
      />
      <Amount
        label={tr("Расходы,") + " " + d.currency}
        value={v.cost}
        onChange={(cost) => change({ ...v, cost })}
      />
    </div>
  );
}
export function List({ a }: { a: Entry[] }) {
  const d = useApp((s) => s.d);
  return a.length ? (
    <>
      {a.map((r) => {
        const Icon = { out: Armchair, home: House, guest: Users }[r.place];
        return (
          <div className="row item" key={r.id}>
            <button
              className="grow"
              onClick={() => set({ panel: "edit", edit: r })}
            >
              <Icon />
              <span>
                {name(d, r)}
                <small>
                  {label(r.at)} · {r.at.slice(11)} · {r.qty}
                  {" " + tr("шт.")}
                </small>
              </span>
              <b>{money(d, r.cost)}</b>
              <ChevronRight size={16} />
            </button>
            <button
              aria-label={tr("Повторить запись")}
              onClick={() =>
                set({ panel: "repeat", edit: { ...r, at: time(), minutes: 0 } })
              }
            >
              <Copy size={17} />
            </button>
          </div>
        );
      })}
    </>
  ) : (
    <p>{tr("Здесь появятся записи о посещениях.")}</p>
  );
}

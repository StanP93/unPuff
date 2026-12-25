import { tr, locale } from "./i18n";
import { useState } from "react";
import { currencies, goals, initial, month, stats, id } from "./domain";
import { save, set, useApp } from "./store";
import {
  coverage,
  expenses,
  Sheet,
  List,
  Fields,
  money,
  number,
  label,
} from "./ui";
import { backup, restore, csv } from "./files";
export function Settings() {
  const { d, panel, venue } = useApp(),
    [g, G] = useState(goals(d)),
    [b, B] = useState(d.base);
  const [target, T] = useState("");
  const open = (panel: string) => set({ panel });
  if (panel === "goals")
    return (
      <Sheet title={tr("Цели и привычки")}>
        <p>
          {tr(
            "Лимиты действуют с текущего месяца. Пустое поле отключает лимит.",
          )}
        </p>
        <Fields v={g} change={G} />
        <h3>{tr("Обычный месяц до unPuff")}</h3>
        <Fields v={b} change={B} />
        <p>
          {tr(
            "Если пропустить, возьмём первый полный месяц наблюдений с записями. Для расходов нужны все чеки.",
          )}
        </p>
        <button
          className="primary"
          onClick={(e) => {
            const invalid = e.currentTarget
              .closest(".sheet")
              ?.querySelector<HTMLInputElement>("input:invalid");
            if (invalid) {
              invalid.reportValidity();
              return;
            }
            return save(
              { base: b, goals: { ...d.goals, [month()]: g } },
              { panel: "" },
            );
          }}
        >
          {tr("Сохранить")}
        </button>
      </Sheet>
    );
  if (panel === "venues")
    return (
      <Sheet title={tr("Заведения")}>
        <button
          className="link"
          onClick={() => {
            const name = prompt(tr("Название заведения"))?.trim();
            if (
              name &&
              !d.venues.some((v) => v.name.toLowerCase() === name.toLowerCase())
            )
              void save({
                venues: [...d.venues, { name, archived: false, id: id() }],
              });
          }}
        >
          {tr("Добавить заведение")}
        </button>
        {d.venues.map((v) => (
          <button
            className="row line"
            key={v.id}
            onClick={() => set({ panel: "venue", venue: v.id })}
          >
            {v.name}
            {v.archived ? " " + tr("· Архив") : ""}
            <small>
              {d.sessions.filter((s) => s.venue === v.id).length}
              {" " + tr("посещ.")}
            </small>
          </button>
        ))}
      </Sheet>
    );
  if (panel === "venue") {
    const v = d.venues.find((v) => v.id === venue)!,
      a = d.sessions.filter((s) => s.venue === venue),
      s = stats(a),
      all = stats(d.sessions);
    function edit(p: Partial<typeof v>) {
      void save({
        venues: d.venues.map((x) => (x === v ? { ...x, ...p } : x)),
      });
    }
    return (
      <Sheet title={v.name}>
        <button className="link" onClick={() => open("venues")}>
          {tr("Все заведения")}
        </button>
        <p>
          {s.visits}
          {" " + tr("посещ. ·") + " "}
          {s.count}
          {" " + tr("шт. ·") + " "}
          {number(s.qty || 0)}
          {" " + tr("шт. за визит")}
        </p>
        {a.length > 0 && (
          <p>
            {tr("Последнее посещение ·") + " "}
            {label(a[0].at, true)}
          </p>
        )}
        <p>
          {tr("По чекам ·") + " "}
          {expenses(d, s)}
          {!d.hidden && s.cost === null && " · " + coverage(s)}{" "}
          {!!all.cost && s.cost !== null && !d.hidden
            ? " · " + Math.round((s.sum / all.cost) * 100) + tr("% расходов")
            : ""}
        </p>
        <p>
          {tr("Средний чек ·") + " "}
          {money(d, s.avg)}
          <br />
          {tr("Максимум ·") + " "}
          {money(d, s.max)}
        </p>
        <details>
          <summary>{tr("Управление")}</summary>
          <button
            onClick={() => {
              const name = prompt(tr("Название"), v.name)?.trim();
              if (
                name &&
                !d.venues.some(
                  (x) => x.name.toLowerCase() === name.toLowerCase(),
                )
              )
                edit({ name });
            }}
          >
            {tr("Переименовать")}
          </button>
          <button onClick={() => edit({ archived: !v.archived })}>
            {v.archived ? tr("Вернуть из архива") : tr("В архив")}
          </button>
          <select
            aria-label={tr("Объединить с")}
            value={target}
            onChange={(e) => T(e.target.value)}
          >
            <option value="">{tr("Объединить с…")}</option>
            {d.venues
              .filter((x) => x !== v)
              .map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
          </select>
          <button
            disabled={!target}
            onClick={() => {
              if (
                confirm(
                  tr(
                    "Перенести все записи в выбранное заведение и удалить дубликат?",
                  ),
                )
              )
                void save(
                  {
                    venues: d.venues.filter((x) => x !== v),
                    sessions: d.sessions.map((s) =>
                      s.venue === venue
                        ? { ...s, venue: target, updated: Date.now() }
                        : s,
                    ),
                  },
                  { panel: "venues" },
                );
            }}
          >
            {tr("Объединить")}
          </button>
        </details>
        <List a={a} />
      </Sheet>
    );
  }
  return (
    <Sheet title={tr("Настройки")}>
      {d.ready && (
        <>
          <button className="line" onClick={() => open("goals")}>
            {tr("Лимиты и исходные показатели")}
          </button>
          <button className="line" onClick={() => open("venues")}>
            {tr("Справочник заведений")}
          </button>
        </>
      )}
      <label>
        {tr("Тема")}
        <select
          value={d.theme}
          onChange={(e) => save({ theme: e.target.value as typeof d.theme })}
        >
          <option value="system">{tr("Системная")}</option>
          <option value="light">{tr("Светлая")}</option>
          <option value="dark">{tr("Тёмная")}</option>
        </select>
      </label>
      <label>
        {tr("Валюта без пересчёта сумм")}
        <select
          value={d.currency}
          onChange={(e) =>
            save({ currency: e.target.value as typeof d.currency })
          }
        >
          {currencies.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </label>
      <label>
        <input
          type="checkbox"
          checked={d.hidden}
          onChange={() => save({ hidden: !d.hidden })}
        />
        {" " + tr("Скрыть суммы в отчётах")}
      </label>
      {d.ready && (
        <button
          className="line"
          onClick={() => set({ page: 0, panel: "", tour: 0 })}
        >
          {tr("Повторить обучение")}
        </button>
      )}
      <h3>{tr("Данные на этом устройстве")}</h3>
      <p>
        {tr(
          "Удаление данных браузера очистит дневник. Копии JSON и таблицы CSV включают все суммы, даже скрытые.",
        )}
      </p>
      <small>
        {d.backup
          ? tr("Последняя выгрузка ·") +
            " " +
            new Date(d.backup).toLocaleString(locale)
          : tr("Копий пока нет")}
      </small>
      {d.sessions.filter((r) => r.updated > d.backup).length >= 5 && (
        <p>{tr("Есть новые записи. Сохраните свежую копию.")}</p>
      )}
      <button className="line" onClick={() => backup(d)}>
        {tr("Скачать копию JSON")}
      </button>
      <button className="line" onClick={() => csv(d)}>
        {tr("Экспорт в CSV")}
      </button>
      <label>
        {tr("Восстановить JSON · unPuff или Дымка")}
        <input
          type="file"
          accept=".json"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void restore(f);
            e.target.value = "";
          }}
        />
      </label>
      <button
        className="danger"
        onClick={async () => {
          if (
            confirm(
              tr(
                "Удалить все записи, цели, черновик и настройки с устройства? Отменить это действие нельзя.",
              ),
            ) &&
            (await save(initial(), { page: 0, panel: "", tour: -1 }))
          ) {
            localStorage.removeItem("unPuff.draft");
            localStorage.removeItem("dymka1");
            location.reload();
          }
        }}
      >
        {tr("Удалить все данные")}
      </button>
    </Sheet>
  );
}

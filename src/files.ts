import { expenses, coverage } from "./ui";
import { tr, locale } from "./i18n";
import {
  date,
  schema,
  legacy,
  stats,
  type Data,
  type Entry,
  type Range,
} from "./domain";
import { money, places, name, reasons, label } from "./ui";
import { notify, save } from "./store";
function download(blob: Blob, ext: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "unPuff-" + date() + "." + ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export function backup(d: Data) {
  download(new Blob([JSON.stringify(d)], { type: "application/json" }), "json");
  void save({ backup: Date.now() });
}
export async function restore(file: File) {
  try {
    const raw = JSON.parse(await file.text()),
      data = raw?.rows ? legacy(raw) : schema.parse(raw);
    if (
      confirm(
        tr("Заменить дневник данными из файла? Записей в копии —") +
          " " +
          data.sessions.length,
      )
    ) {
      if (
        await save(
          {
            ...data,
            sessions: data.sessions.sort((a, b) => b.at.localeCompare(a.at)),
          },
          { panel: "", page: 0 },
        )
      ) {
        localStorage.removeItem("unPuff.draft");
        notify(tr("Дневник восстановлен"));
      }
    }
  } catch {
    alert(
      tr("Файл повреждён или имеет неизвестный формат. Дневник не изменён."),
    );
  }
}
export function csv(d: Data) {
  const rows = [
    [
      tr("Начало"),
      tr("Кальяны"),
      d.currency,
      tr("Место"),
      tr("Название"),
      tr("Минуты"),
      tr("Причина"),
      tr("Заметка"),
    ],
    ...d.sessions.map((r) => [
      r.at,
      r.qty,
      r.cost === null ? "" : r.cost / 100,
      places[r.place],
      name(d, r),
      r.minutes || "",
      reasons[r.reason as keyof typeof reasons] || "",
      r.note,
    ]),
  ];
  const content = rows
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            (/^[\s]*[=@+\-]/.test(String(v)) ? "'" : "") +
            String(v).replaceAll('"', '""') +
            '"',
        )
        .join(";"),
    )
    .join("\r\n");
  download(
    new Blob(["\ufeff", content], { type: "text/csv;charset=utf-8" }),
    "csv",
  );
}
export async function card(
  d: Data,
  a: Entry[],
  range: Range,
  hide: boolean,
  tall: boolean,
  filter: string,
) {
  await document.fonts.ready;
  const canvas = document.createElement("canvas"),
    s = stats(a);
  canvas.width = 1080;
  canvas.height = tall ? 1920 : 1080;
  const c = canvas.getContext("2d")!,
    h = canvas.height;
  c.fillStyle = "#eeeafa";
  c.fillRect(0, 0, 1080, h);
  function text(str: string, y: number, size: number, color = "#27223b") {
    c.fillStyle = color;
    c.font = "700 " + size + 'px "Manrope Variable", sans-serif';
    c.fillText(str, 82, y, 916);
  }
  text("unPuff", 120, 58, "#6b4bc3");
  text(label(range[0], true) + " — " + label(range[1], true), 210, 37);
  if (filter) text(filter, 270, 30);
  const top = tall ? 600 : 430;
  text(String(s.count), top, 148);
  text(tr("Кальянов за период"), top + 62, 42);
  text(tr("Посещений  ·") + " " + s.visits, top + 166, 40);
  text(tr("Дней с кальяном  ·") + " " + s.days, top + 235, 40);
  if (!hide)
    text(
      (s.cost === null ? coverage(s) + " · " : tr("Расходы  ·") + " ") +
        expenses(d, s, false),
      top + 310,
      40,
    );
  c.fillStyle = "#fff9dc";
  c.beginPath();
  c.arc(799, h - 197, 115, 0, Math.PI * 2);
  c.fill();
  for (let i = 0; i < 3; i++) {
    c.fillStyle = ["#c5b9ef", "#a392dc", "#6b55a5"][i];
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= 1080; x += 3)
      c.lineTo(x, h - 180 + 55 * i + Math.sin(x / 160 + i * 2) * 55);
    c.lineTo(1080, h);
    c.fill();
  }
  canvas.toBlob((b) => b && download(b, "png"));
}

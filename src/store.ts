import { tr, locale } from "./i18n";
import Dexie from "dexie";
import { create } from "zustand";
import { initial, legacy, schema, type Data, type Entry } from "./domain";
const db = new Dexie("unPuff");
db.version(1).stores({ journal: "" });
const table = db.table<Data, number>("journal");
export async function load() {
  let d = await table.get(1);
  if (!d) {
    const old = localStorage.getItem("dymka1");
    d =
      old && JSON.parse(old)?.rows?.length
        ? legacy(JSON.parse(old))
        : initial();
    await table.put(d, 1);
  }
  return schema.parse(d);
}
type State = {
  d: Data;
  page: number;
  panel: string;
  edit?: Entry;
  day?: string;
  venue?: string;
  tour: number;
  toast?: string;
  undo?: () => void;
};
export const useApp = create<State>(() => ({
  d: initial(),
  page: 0,
  panel: "",
  tour: -1,
}));
export const set = useApp.setState;
let timeout: number;
export function notify(toast: string, undo?: () => void) {
  clearTimeout(timeout);
  set({ toast, undo });
  timeout = window.setTimeout(() => set({ toast: "", undo: undefined }), 5500);
}
export async function save(change: Partial<Data>, after: Partial<State> = {}) {
  const before = useApp.getState().d;
  try {
    const d = schema.parse({
      ...before,
      ...change,
      updated: Math.max(Date.now(), before.updated + 1),
    });
    await db.transaction("rw", table, async () => {
      if ((await table.get(1))?.updated !== before.updated)
        throw Error("conflict");
      await table.put(d, 1);
    });
    set({ d, toast: "", undo: undefined, ...after });
    return true;
  } catch (e) {
    console.error(e);
    alert(
      tr(
        "Запись не сохранена. Проверьте поля и свободное место. Если дневник менялся в другой вкладке, обновите страницу.",
      ),
    );
    return false;
  }
}
export const close = () => set({ panel: "", edit: undefined, day: undefined });

import i18next from "i18next";
import ru from "./locales/ru.json";
export const locale = "ru";
void i18next.init({
  lng: locale,
  fallbackLng: "ru",
  resources: { ru: { translation: ru } },
  initAsync: false,
  keySeparator: false,
  nsSeparator: false,
  interpolation: { escapeValue: false },
});
export const tr = (key: keyof typeof ru) => i18next.t(key);

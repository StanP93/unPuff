import { tr, locale } from "./i18n";
import { createRoot } from "react-dom/client";
import { useState, useEffect } from "react";
import { MotionConfig, LazyMotion, domAnimation, m } from "motion/react";
import {
  House,
  Eye,
  EyeOff,
  CalendarDays,
  ChartNoAxesColumn,
  Settings2,
  Plus,
} from "lucide-react";
import "@fontsource-variable/manrope/index.css";
import "./style.css";
import { Home, Intro } from "./Home";
import { EntryForm } from "./EntryForm";
import { Settings } from "./Settings";
import { Explore } from "./Explore";
import { save, load, set, useApp } from "./store";
function Tour({ i }: { i: number }) {
  const ref = ["timer", "limits", "add", "analytics"][i];
  const [pos, P] = useState<DOMRect>();
  useEffect(() => {
    const el = document.getElementById(ref)!;
    el.scrollIntoView({ block: "center", behavior: "instant" });
    function measure() {
      P(el.getBoundingClientRect());
    }
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure);
    };
  }, [i]);
  return (
    <div
      className="tour"
      role="dialog"
      aria-modal="true"
      onKeyDown={(e) => {
        if (e.key === "Escape") set({ tour: -1 });
      }}
    >
      {pos && (
        <>
          <div
            className="spot"
            style={{
              left: pos.x - 3,
              top: pos.y - 3,
              width: pos.width + 6,
              height: pos.height + 6,
            }}
          />
          <section
            style={
              pos.top > innerHeight / 2
                ? { bottom: innerHeight - pos.top + 14 }
                : { top: pos.bottom + 14 }
            }
          >
            <small>{i + 1} / 4</small>
            <p>
              {
                [
                  tr(
                    "Здесь будет видно, сколько времени прошло с последнего кальяна.",
                  ),
                  tr(
                    "Сверяйте количество кальянов и расходы с лимитами на месяц.",
                  ),
                  tr("После оплаты нажмите плюс, чтобы записать посещение."),
                  tr(
                    "Сравнивайте периоды и находите закономерности в аналитике.",
                  ),
                ][i]
              }
            </p>
            <div className="row">
              <button onClick={() => set({ tour: -1 })}>
                {tr("Пропустить")}
              </button>
              <button
                className="primary"
                autoFocus
                onClick={() => set({ tour: i === 3 ? -1 : i + 1 })}
              >
                {i === 3 ? tr("Готово") : tr("Далее")}
              </button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
function App() {
  const { d, page, panel, tour, toast, undo } = useApp();
  const [now, N] = useState(new Date());
  useEffect(() => {
    const refresh = () => N(new Date()),
      t = setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    function update() {
      const mode =
        d.theme === "system" ? (mq.matches ? "dark" : "light") : d.theme;
      document.documentElement.dataset.theme = mode;
      document
        .querySelector("meta[name=theme-color]")
        ?.setAttribute("content", mode === "dark" ? "#16161e" : "#f7f7fa");
    }
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [d.theme]);
  const names = [tr("Главная"), tr("История"), tr("Аналитика")];
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation}>
        <div inert={tour >= 0}>
          <header>
            {toast && (
              <div className="toast" role="status">
                {toast}
                {undo && (
                  <button onClick={() => undo()}>{tr("Отменить")}</button>
                )}
              </div>
            )}

            <div className="brand">
              <img alt="" src="./mark.svg" />
              unPuff
            </div>
            {d.ready && (
              <nav>
                {[House, CalendarDays, ChartNoAxesColumn].map((Icon, i) => (
                  <button
                    id={i === 2 ? "analytics" : undefined}
                    aria-current={page === i ? "page" : undefined}
                    key={i}
                    onClick={() => {
                      set({ page: i });
                      scrollTo(0, 0);
                    }}
                  >
                    <Icon />
                    {names[i]}
                  </button>
                ))}
                <button
                  id="add"
                  className="fab"
                  aria-label={tr("Добавить запись")}
                  onClick={() =>
                    set({ panel: "new", day: undefined, edit: undefined })
                  }
                >
                  <Plus />
                </button>
              </nav>
            )}
            <div className="row tools">
              {d.ready && (
                <button
                  aria-label={
                    d.hidden ? tr("Показать суммы") : tr("Скрыть суммы")
                  }
                  onClick={() => save({ hidden: !d.hidden })}
                >
                  {d.hidden ? <EyeOff /> : <Eye />}
                </button>
              )}
              <button
                aria-label={tr("Настройки")}
                onClick={() => set({ panel: "settings" })}
              >
                <Settings2 />
              </button>
            </div>
          </header>
          <main>
            {!d.ready ? (
              <Intro />
            ) : (
              <>
                <div className="row heading">
                  <h2>
                    {page
                      ? names[page]
                      : now.toLocaleString(locale, {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                        })}
                  </h2>
                </div>
                <m.div
                  key={page}
                  initial={false}
                  animate={{ opacity: [0.85, 1] }}
                  transition={{ duration: 0.16 }}
                >
                  {page === 0 ? (
                    <Home now={now} />
                  ) : (
                    <Explore history={page === 1} />
                  )}
                </m.div>
              </>
            )}
          </main>
        </div>
        {tour >= 0 && <Tour i={tour} />}
        {panel &&
          (["edit", "new", "repeat"].includes(panel) ? (
            <EntryForm />
          ) : (
            <Settings key={panel} />
          ))}
      </LazyMotion>
    </MotionConfig>
  );
}
const root = createRoot(document.getElementById("root")!);
load()
  .then((d) => {
    set({ d });
    root.render(<App />);
  })
  .catch((e) => {
    console.error(e);
    root.render(
      <p>
        {tr(
          "Не удалось открыть дневник. Проверьте доступ к хранилищу браузера и перезагрузите страницу.",
        )}
      </p>,
    );
  });

import { expect, test } from "@playwright/test";
test("дневник, аналитика, резервная копия и офлайн", async ({
  page: p,
  context,
}) => {
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const click = (name: string) =>
    p
      .getByRole("button", { name, exact: true })
      .first()
      .click({ timeout: 3500 });
  await p.goto("/");
  await p.getByText("Ваш обычный месяц").waitFor({ timeout: 4000 });
  await p.screenshot({ path: "test-results/intro.png" });
  await p.locator("input").first().fill("12");
  await p.locator("input").last().fill("1800");
  await click("Продолжить");
  await click("Продолжить");
  await p.locator("input").first().fill("8");
  await p.locator("input").last().fill("1200");
  await click("Открыть дневник");
  for (let i = 0; i < 3; i++) await click("Далее");
  await click("Готово");
  await click("Добавить запись");
  await p.getByPlaceholder("Название заведения").fill("Луна");
  await click("Больше");
  await p.getByLabel("Общий чек").fill("195.50");
  await click("Сохранить");
  await expect(p.locator(".item")).toContainText("195,5");
  await p.reload();
  await p.locator(".item").waitFor({ timeout: 5000 });
  await p.waitForTimeout(300);
  await p.screenshot({ path: "test-results/home.png" });
  await click("Аналитика");
  await expect(p.locator("table")).toContainText("195,5");
  await click("Скачать карточку");
  const download = p.waitForEvent("download");
  await click("Скачать PNG");
  expect((await download).suggestedFilename()).toMatch(/png$/);
  await click("Закрыть");
  await click("История");
  await click("Список");
  await p.locator(".item button").first().click();
  await p.getByLabel("Общий чек").fill("0");
  await click("Сохранить");
  await expect(p.locator(".item")).toContainText("0 BYN");
  await click("Настройки");
  const backup = p.waitForEvent("download");
  await click("Скачать копию JSON");
  const saved = await (await backup).path();
  p.on("dialog", (d) => d.accept());
  await click("Удалить все данные");
  await click("Пропустить всё");
  await click("Настройки");
  await p.locator("input[type=file]").setInputFiles(saved!);
  await expect(p.locator(".item")).toContainText("Луна");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await p.reload();
  await expect(p.locator(".item")).toContainText("Луна");
  expect(errors).toEqual([]);
});
test("размеры и темы", async ({ page: p }) => {
  await p.goto("/");
  await p.getByText("Пропустить всё").click({ timeout: 3500 });
  await p.emulateMedia({ colorScheme: "dark" });
  await expect(p.locator("body")).toHaveCSS(
    "background-color",
    "rgb(22, 22, 30)",
  );
  for (const width of [320, 390, 768, 1280]) {
    await p.setViewportSize({ width, height: 850 });
    for (const name of ["История", "Аналитика", "Главная"]) {
      await p.getByRole("button", { name, exact: true }).click();
      await p.waitForTimeout(200);
      expect(
        await p.evaluate(() => document.body.scrollWidth),
        name,
      ).toBeLessThanOrEqual(width);
      if (width === 1280 || width === 390)
        await p.screenshot({ path: "test-results/" + name + width + ".png" });
    }
  }
});
test("черновик, отмена, сравнения и скрытие сумм", async ({ page: p }) => {
  const click = (name: string) =>
    p
      .getByRole("button", { name, exact: true })
      .first()
      .click({ timeout: 4000 });
  await p.goto("/");
  await click("Пропустить всё");
  await click("Добавить запись");
  await p.getByLabel("Общий чек").fill("140");
  await click("Закрыть");
  await click("Добавить запись");
  await expect(p.getByLabel("Общий чек")).toHaveValue("140");
  await expect(p.getByText("Восстановлен черновик")).toBeVisible();
  await click("Начать заново");
  await expect(p.getByLabel("Общий чек")).toHaveValue("");
  await p.getByLabel("Общий чек").fill("140");
  await click("Сохранить");
  await click("Отменить");
  await expect(p.locator(".item")).toHaveCount(0);
  await click("Добавить запись");
  await p.getByLabel("Общий чек").fill("140");
  await click("Сохранить");
  await click("Скрыть суммы");
  await expect(p.locator("main")).not.toContainText("140");
  await click("Аналитика");
  await p.getByText("Период и сравнение").click();
  await p.getByLabel("Сравнить").selectOption("custom");
  await expect(p.locator("input[type=date]")).toHaveCount(4);
  await expect(p.locator("main")).not.toContainText("140");
  await p.locator(".bar").filter({ hasText: "1" }).first().click();
  await expect(p.locator("[role=dialog] .item")).toHaveCount(1);
});
test("узкий экран, ошибки ввода, неизвестный чек и сравнение с нулём", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 320, height: 568 });
  await p.goto("/");
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await click("Пропустить всё");
  await expect(p.locator("nav #add")).toBeInViewport();
  await click("Добавить запись");
  const save = p.getByRole("button", { name: "Сохранить", exact: true });
  await expect(save).toBeInViewport({ ratio: 1 });
  const sum = p.getByLabel("Общий чек");
  await sum.fill("123,456");
  await save.click();
  await expect(sum).toHaveValue("123,456");
  await expect(p.getByRole("alert")).toBeVisible();
  await sum.fill("");
  await save.click();
  await expect(p.locator("#limits")).toContainText("Нет суммы");
  await click("Добавить запись");
  await sum.fill("1 200,50");
  await save.click();
  await expect(p.locator("#limits")).toContainText("По чекам · 1 из 2");
  await click("История");
  await expect(p.locator(".monthTotals strong")).toHaveText(["1", "2", "2"]);
  const marked = p.locator(".calendar .hit");
  await expect(marked).toHaveCount(1);
  await expect(marked).toContainText("2 шт.");
  await marked.click();
  await expect(marked).toHaveAttribute("aria-pressed", "true");
  await expect(p.locator(".item")).toHaveCount(2);
  await click("Аналитика");
  await expect(p.locator(".compareSummary")).toBeInViewport({ ratio: 1 });
  await expect(p.locator(".compareSummary")).toContainText(
    "В прошлом периоде нет записей",
  );
  await expect(p.locator(".compareSummary")).toContainText(/1\s200,5 BYN/);
  await p.getByText("Период и сравнение").click();
  const dates = p.locator(".dates input");
  const a = await dates.nth(0).boundingBox(),
    b = await dates.nth(1).boundingBox();
  expect(b!.y).toBeGreaterThan(a!.y + a!.height);
});

import { openGroupManagement } from "./helpers/navigation";
import { readFile } from "node:fs/promises";
import type { StudentDatabase } from "../src/types";
import { expect, test, type Page } from "@playwright/test";

const start = async (page: Page) => {
  await page.goto("/?demo=1&freshDemo=1");
  await page.getByRole("button", { name: "Nicht mehr anzeigen" }).click();
  await page.evaluate(() => window.history.replaceState({}, "", "/?demo=1"));
  await expect(page.locator(".local-save-status")).toContainText("Lokal gespeichert", { timeout: 30_000 });
};
const addGroup = async (page: Page) => {
  await openGroupManagement(page);
  await page.getByRole("button", { name: "Keine Liste? Lerngruppe manuell anlegen", exact: true }).click();
  const form = page.getByRole("region", { name: "Keine Liste? Lerngruppe manuell anlegen" });
  await form.getByLabel("Fach", { exact: true }).fill("Sicherheits-Testfach");
  await form.getByLabel("Klasse", { exact: true }).fill("TEST");
  await form.getByRole("switch", { name: "Automatisches Security-Token verwenden" }).click();
  await form.getByLabel("Klassenpasswort", { exact: true }).fill("Synthetisches Testpasswort");
  await form.getByRole("button", { name: "Lerngruppe anlegen", exact: true }).click();
};

test("wechselt Lerngruppen per Navigations-Dropdown und sperrt die vorherige Sitzung", async ({ page }) => {
  await start(page);
  const selection = page.getByRole("combobox", { name: "Lerngruppe in der Navigation" });
  await page.getByRole("button", { name: "Lerngruppen-Auswahl öffnen" }).click();
  const original = await selection.inputValue();
  await addGroup(page);
  await page.getByRole("button", { name: "Lerngruppen-Auswahl öffnen" }).click();
  await expect(selection).not.toHaveValue(original, { timeout: 20_000 });
  const created = await selection.inputValue();
  await expect(page.locator(".app-navigation-security-button")).toHaveAttribute("aria-label", "Klasse sperren");
  await selection.selectOption(original);
  await selection.selectOption(created);
  await expect(page.locator(".app-navigation-security-button")).toHaveAttribute("aria-label", "Klasse entsperren");
  await expect(page.locator(".local-save-status")).toContainText("Lokal gespeichert", { timeout: 30_000 });
  await page.reload();
  await page.getByRole("button", { name: "Lerngruppen-Auswahl öffnen" }).click();
  await expect(page.getByRole("combobox", { name: "Lerngruppe in der Navigation" }).getByRole("option", { name: "Sicherheits-Testfach · TEST" })).toHaveCount(1);
});

test("erhält bei fehlgeschlagenem atomarem Schreiben den bisherigen Browserdatenstand", async ({ page }) => {
  await start(page);
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
      if (key === "app-storage") throw new DOMException("Synthetic quota test", "QuotaExceededError");
      return put.call(this, value, key!);
    };
  });
  await addGroup(page);
  await expect(page.getByRole("heading", { name: "Lokaler Speicherfehler" })).toBeVisible({ timeout: 20_000 });
  await page.reload();
  const selection = page.getByRole("combobox", { name: "Lerngruppe in der Navigation" });
  await page.getByRole("button", { name: "Lerngruppen-Auswahl öffnen" }).click();
  await expect(selection).toBeVisible();
  await expect(selection.getByRole("option", { name: "Sicherheits-Testfach · TEST" })).toHaveCount(0);
  await expect(selection.locator('option[value]:not([value=""])')).toHaveCount(1);
});

test("übernimmt historische localStorage-Gruppen und entsperrt sie nach Migration und Neustart mit demselben Passwort", async ({ page }) => {
  const legacy = JSON.parse(await readFile(new URL("../src/utils/__fixtures__/legacyCrypto.json", import.meta.url), "utf8")) as { password: string; database: StudentDatabase };
  await page.addInitScript((database) => {
    if (!localStorage.getItem("synthetic-legacy-seeded")) {
      localStorage.setItem("notenrechner-english-nrw-student-database", JSON.stringify(database));
      localStorage.setItem("synthetic-legacy-seeded", "1");
    }
  }, legacy.database);
  await page.goto("/");
  await page.getByRole("button", { name: "Nicht mehr anzeigen" }).click();
  const selection = page.getByRole("combobox", { name: "Lerngruppe in der Navigation" });
  await page.getByRole("button", { name: "Lerngruppen-Auswahl öffnen" }).click();
  await expect(selection).toHaveValue("legacy-group");
  const unlock = async () => {
    await page.locator(".app-navigation-security-button").click();
    await page.locator("#header-unlock-password").fill(legacy.password);
    await page.getByRole("button", { name: "Entsperren", exact: true }).click();
    await expect(page.locator(".app-navigation-security-button")).toHaveAttribute("aria-label", "Klasse sperren", { timeout: 20_000 });
  };
  await unlock();
  const search = page.getByRole("textbox", { name: "Schüler:innen und Klassenarbeiten durchsuchen" });
  await search.fill("Fiktiv");
  await expect(page.locator("#global-search-results").getByRole("option", { name: /Fiktiv, Testkind Ä/ })).toBeVisible();
  await expect(page.locator(".local-save-status")).toContainText("Lokal gespeichert", { timeout: 30_000 });
  await page.locator(".app-navigation-security-button").click();
  await expect(page.locator(".local-save-status")).toContainText("Lokal gespeichert", { timeout: 30_000 });
  await page.reload();
  await unlock();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("notenrechner-english-nrw-student-database")!).groups[0].passwordVerifier.cryptoVersion)).toBeUndefined();
});

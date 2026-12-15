import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/?demo=1&freshDemo=1");
  await page.getByRole("button", { name: "Einführung schließen" }).click();
});

test("entsperrt die Lerngruppe direkt im Navigations-Dropdown und sperrt sie wieder", async ({ page }) => {
  const navigation = page.getByRole("navigation", { name: "Hauptnavigation" });
  const trigger = navigation.getByRole("button", { name: "Lerngruppen-Auswahl öffnen" });
  const panel = navigation.getByRole("dialog");
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(panel.getByRole("combobox", { name: "Lerngruppe in der Navigation" })).toBeVisible();
  const password = panel.locator("#header-unlock-password");
  await password.fill("falsch");
  await password.press("Enter");
  await expect(panel.getByRole("alert")).toHaveText("Das Klassenpasswort ist falsch.");
  await expect(password).toHaveAttribute("aria-invalid", "true");
  await password.fill("demo");
  await expect(panel.getByRole("alert")).toHaveCount(0);
  await password.press("Enter");
  await expect(panel).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(navigation.getByRole("button", { name: "Klasse sperren", exact: true })).toBeVisible();
  await trigger.click();
  await expect(panel).toContainText("Bereit für deine Korrektur");
  await panel.getByRole("button", { name: "Jetzt sperren" }).click();
  await expect(panel.getByRole("heading", { name: "Lerngruppe entsperren" })).toBeVisible();
  await expect(panel.locator("#header-unlock-password")).toHaveValue("");
});

test("schließt mit Escape und Außenklick und verwirft das eingegebene Passwort", async ({ page }) => {
  const trigger = page.getByRole("button", { name: "Lerngruppen-Auswahl öffnen" });
  await page.locator(".app-navigation-security-button").click();
  const password = page.locator("#header-unlock-password");
  await expect(password).toBeFocused();
  await password.fill("privat");
  await password.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(password).toHaveValue("");
  await password.fill("verwerfen");
  await page.getByRole("heading", { name: "Erwartungshorizont Studio", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await trigger.click();
  await expect(password).toHaveValue("");
});

test("hält Auswahl und Entsperrformular auch mobil innerhalb der Navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Lerngruppen-Auswahl öffnen" }).click();
  const panel = page.getByRole("navigation", { name: "Hauptnavigation" }).getByRole("dialog");
  await expect(panel.getByRole("button", { name: "Entsperren", exact: true })).toBeVisible();
  const bounds = await panel.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(390);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});


test("öffnet die Verwaltung über das Dropdown und hält die Hauptnavigation erreichbar", async ({ page }) => {
  const navigation = page.getByRole("navigation", { name: "Hauptnavigation" });
  await expect(navigation.getByRole("tab", { name: "Lerngruppen", exact: true })).toHaveCount(0);
  const trigger = navigation.getByRole("button", { name: "Lerngruppen-Auswahl öffnen" });
  await trigger.click();
  await page.locator("#header-unlock-password").fill("verwerfen");
  await navigation.getByRole("button", { name: "Lerngruppen verwalten", exact: true }).click();
  await expect(navigation.getByRole("dialog")).toHaveCount(0);
  const management = page.getByRole("region", { name: "Lerngruppen", exact: true });
  await expect(management).toBeVisible();
  await expect(management).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-current", "page");
  await expect(navigation.getByRole("tab", { name: "Übersicht", exact: true })).toHaveAttribute("tabindex", "0");
  await trigger.click();
  await expect(page.locator("#header-unlock-password")).toHaveValue("");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(navigation.getByRole("tab", { name: "Übersicht", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("tabpanel", { name: "Übersicht", exact: true })).toBeVisible();
});

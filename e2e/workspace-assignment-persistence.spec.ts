import { openGroupManagement } from "./helpers/navigation";
import { expect, test } from "@playwright/test";

test("persists a group assignment for an archived workspace copy after reload", async ({ page }) => {
  const subject = "Testfach";
  const className = "9z";
  const groupLabel = `${subject} · ${className}`;

  await page.goto("/?demo=1&freshDemo=1");
  await page.getByRole("button", { name: "Nicht mehr anzeigen" }).click();
  await page.evaluate(() => window.history.replaceState({}, "", "/?demo=1"));

  await page.getByRole("tab", { name: "Klassenarbeit korrigieren" }).click();
  await page.getByRole("tab", { name: "Ergebnis & Druck", exact: true }).click();
  await page.getByRole("button", { name: "Vorlage im Archiv speichern" }).click();
  await expect(page.getByRole("heading", { name: "Erwartungshorizont-Archiv" })).toBeVisible();

  await openGroupManagement(page);
  await page.getByRole("button", { name: "Keine Liste? Lerngruppe manuell anlegen", exact: true }).click();
  const manualGroupForm = page.getByRole("region", { name: "Keine Liste? Lerngruppe manuell anlegen" });
  await manualGroupForm.getByLabel("Fach").fill(subject);
  await manualGroupForm.getByLabel("Klasse").fill(className);
  await manualGroupForm.getByRole("switch", { name: "Automatisches Security-Token verwenden" }).click();
  await manualGroupForm.getByLabel("Klassenpasswort").fill("e2e-test-passwort");
  await manualGroupForm.getByRole("button", { name: "Lerngruppe anlegen" }).click();
  await expect(page.getByRole("button", { name: groupLabel, exact: true })).toBeVisible();

  await page.getByRole("tab", { name: "Archiv" }).click();
  await page.getByTitle("Lerngruppe zuordnen").click();
  await page.getByLabel("Lerngruppe auswählen").selectOption({ label: groupLabel });
  await page.getByTitle("Ausgewählter Lerngruppe zuordnen").click();
  await expect(page.getByRole("tab", { name: "Klassenarbeit korrigieren", selected: true })).toBeVisible();
  await expect(page.locator(".local-save-status")).toHaveClass(/local-save-status-saved/);

  await page.reload();
  await page.getByRole("tab", { name: "Archiv" }).click();
  await expect(page.getByText(new RegExp(`Zugeordnet: .*${groupLabel}`))).toBeVisible();
});

import type { Page } from "@playwright/test";

export const openGroupManagement = async (page: Page) => {
  const trigger = page.getByRole("button", { name: "Lerngruppen-Auswahl öffnen" });
  if (await trigger.getAttribute("aria-expanded") !== "true") await trigger.click();
  await page.getByRole("button", { name: "Lerngruppen verwalten", exact: true }).click();
};

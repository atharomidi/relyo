import { expect, test } from "@playwright/test";

const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;
const hasCredentials = Boolean(email && password);

test.describe("authenticated app flows", () => {
  test.skip(!hasCredentials, "Set E2E_EMAIL and E2E_PASSWORD to run authenticated flows.");

  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email ?? "");
    await page.getByLabel("Password").fill(password ?? "");

    await Promise.all([
      page.waitForURL(/\/(dashboard|onboarding)(?:$|\?)/, { timeout: 20_000 }),
      page.getByRole("button", { name: "Sign in" }).click(),
    ]);
  });

  test("loads onboarding or the main authenticated routes", async ({ page }) => {
    if (page.url().includes("/onboarding")) {
      await expect(page.getByRole("heading", { name: "Welcome" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Continue" })).toBeVisible();
      await expect(page.getByText("Set up your first measurable commitment")).toBeVisible();
      return;
    }

    await expect(
      page.getByRole("heading", { name: "What did you commit to today?" }),
    ).toBeVisible();

    await page.goto("/commitments");
    await expect(page.getByRole("heading", { name: "Commitments" })).toBeVisible();

    await page.goto("/commitments/new");
    await expect(page.getByRole("heading", { name: "New commitment" })).toBeVisible();
    await expect(page.getByLabel("Title")).toBeVisible();
    await expect(page.getByLabel("Success definition")).toBeVisible();
    await expect(page.getByLabel("Minimum version")).toBeVisible();

    await page.goto("/review");
    await expect(page.getByRole("heading", { name: "Weekly review" })).toBeVisible();

    await page.goto("/insights");
    await expect(page.getByRole("heading", { name: "Insights" })).toBeVisible();

    await page.goto("/experiments");
    await expect(page.getByRole("heading", { name: "Experiments" })).toBeVisible();
  });
});

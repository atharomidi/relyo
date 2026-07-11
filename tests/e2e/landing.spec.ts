import { expect, test } from "@playwright/test";

test.describe("landing page", () => {
  test("shows the headline and primary calls to action", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("link", { name: "Relyo" }).first()).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: "Build discipline through better commitments.",
      }),
    ).toBeVisible();
    await expect(page.getByText("Plan what matters")).toBeVisible();
    await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Sign up" })).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Start with one commitment" }).first(),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "See how it works" })).toBeVisible();
  });

  test("shows the product explanation sections", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { name: "One clear loop for follow-through." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Calm evidence beats self-judgment." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Commit clearly" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Record honestly" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Learn from patterns" })).toBeVisible();
    await expect(
      page.getByText("Most productivity tools help you organize tasks."),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Make one commitment you can measure." }),
    ).toBeVisible();
  });
});

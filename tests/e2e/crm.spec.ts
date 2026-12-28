import { expect, test, type Page } from "@playwright/test";

async function login(page: Page, user: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(`${user}@test.local`);
  await page.getByLabel("Password").fill("Test-password-123");
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL((url) => url.pathname !== "/login");
}
const dialog = (page: Page) => page.getByRole("dialog");
const toast = (page: Page, text: string) => expect(page.getByText(text, { exact: true }).first()).toBeVisible();
const run = Date.now().toString().slice(-6);

test("protects routes and rejects bad or disabled logins", async ({ page }) => {
  await page.goto("/contacts");
  await expect(page).toHaveURL(/\/login\?next=%2Fcontacts/);
  await page.getByLabel("Email").fill("rep1@test.local");
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "do not match" })).toBeVisible();

  await login(page, "disabled");
  await expect(page.getByRole("heading", { name: "Your account is not active" })).toBeVisible();
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/pending/);
});

test("new lead workflow: company, contact, deal, activity, task, pipeline", async ({ page }) => {
  await login(page, "rep1");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  await page.getByRole("link", { name: "Companies", exact: true }).click();
  await page.getByRole("button", { name: "New company" }).click();
  await dialog(page).getByRole("button", { name: "Create company" }).click();
  await expect(dialog(page).getByText("Company name is required")).toBeVisible();
  await dialog(page).getByLabel("Company name").fill(`E2E Store ${run}`);
  await dialog(page).getByLabel("Website").fill("e2e.example.com");
  await dialog(page).getByRole("button", { name: "Create company" }).click();
  await expect(page.getByRole("heading", { name: `E2E Store ${run}` })).toBeVisible();

  await page.getByRole("link", { name: "Contacts", exact: true }).click();
  await page.getByRole("button", { name: "New contact" }).click();
  await dialog(page).getByLabel("First name").fill("Eli");
  await dialog(page).getByLabel("Last name").fill(`Tester${run}`);
  await dialog(page).getByLabel("Email").fill(`eli${run}@example.com`);
  await dialog(page).getByLabel("Company").selectOption({ label: `E2E Store ${run}` });
  await dialog(page).getByRole("button", { name: "Create contact" }).click();
  await expect(page.getByRole("heading", { name: `Eli Tester${run}` })).toBeVisible();
  const contactUrl = page.url();

  // Duplicate warning on the same email.
  await page.goto("/contacts");
  await page.getByRole("button", { name: "New contact" }).click();
  await dialog(page).getByLabel("First name").fill("Copy");
  await dialog(page).getByLabel("Last name").fill("Cat");
  await dialog(page).getByLabel("Email").fill(`eli${run}@example.com`);
  await dialog(page).getByRole("button", { name: "Create contact" }).click();
  await expect(dialog(page).getByText("This may be a duplicate contact:")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.goto(contactUrl);
  await page.getByLabel("What happened?").fill("Asked about wholesale prices");
  await page.getByRole("button", { name: "Log activity" }).click();
  await toast(page, "Activity logged");
  await expect(page.getByRole("listitem").filter({ hasText: "Asked about wholesale prices" })).toBeVisible();

  await page.getByRole("button", { name: "New task" }).click();
  await dialog(page).getByLabel("Task", { exact: true }).fill(`Send quote ${run}`);
  await dialog(page).getByLabel("Due date and time").fill("2020-01-01T09:00");
  await dialog(page).getByRole("button", { name: "Create task" }).click();
  await toast(page, "Task created");

  await page.getByRole("button", { name: "New deal" }).click();
  await dialog(page).getByLabel("Deal title").fill(`E2E deal ${run}`);
  await dialog(page).getByLabel("Expected value (PHP)").fill("25000");
  await dialog(page).getByRole("button", { name: "Create deal" }).click();
  await expect(page.getByRole("heading", { name: `E2E deal ${run}` })).toBeVisible();
  await expect(page.getByText("Deal created in Lead")).toBeVisible();
  const dealUrl = page.url();

  // Drag with the mouse from Lead to Proposal, then confirm it survived a reload.
  await page.goto("/pipeline");
  const card = page.locator("li", { hasText: `E2E deal ${run}` });
  await expect(card.getByText("₱25,000")).toBeVisible();
  const from = await card.getByText("₱25,000").boundingBox();
  const to = await page.getByRole("region", { name: "Proposal" }).boundingBox();
  await page.mouse.move(from!.x + 5, from!.y + 5);
  await page.mouse.down();
  await page.mouse.move(to!.x + to!.width / 2, to!.y + 120, { steps: 15 });
  await page.mouse.up();
  await toast(page, "Moved to Proposal");
  await page.reload();
  await expect(page.getByRole("region", { name: "Proposal" }).getByText(`E2E deal ${run}`)).toBeVisible();

  // The card menu works without dragging.
  await page.getByLabel(`Move E2E deal ${run} to stage`).selectOption("won");
  await toast(page, "Moved to Won");
  await page.goto(dealUrl);
  await expect(page.getByText("Stage changed from Proposal to Won")).toBeVisible();

  // Overdue task: visible, then completed.
  await page.goto("/tasks?view=overdue");
  await expect(page.getByText(`Send quote ${run}`)).toBeVisible();
  await page.getByRole("button", { name: `Mark Send quote ${run} completed` }).click();
  await toast(page, "Task completed");
  await expect(page.getByText(`Send quote ${run}`)).toBeHidden();

  // Search, edit, then archive.
  await page.goto("/contacts");
  await page.getByRole("searchbox").fill(`eli tester${run}`);
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("link", { name: `Eli Tester${run}` }).click();
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await dialog(page).getByLabel("Status").selectOption("customer");
  await dialog(page).getByRole("button", { name: "Save contact" }).click();
  await toast(page, "Contact saved");
  await page.getByRole("button", { name: "Archive", exact: true }).click();
  await dialog(page).getByRole("button", { name: "Archive contact" }).click();
  await toast(page, "Contact archived");

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});

test("Super Admin can disable and re-activate a user; a rep cannot see team settings", async ({ page }) => {
  await login(page, "rep1");
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Team" })).toBeHidden();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login/);

  await login(page, "admin");
  await page.goto("/settings");
  const row = page.locator("li", { hasText: "rep2@test.local" });
  await row.getByRole("button", { name: "Disable access" }).click();
  await expect(row.getByText("No access")).toBeVisible();
  await row.getByRole("button", { name: "Activate" }).click();
  await expect(row.getByText("No access")).toBeHidden();
});

test("sends an expired session back to the login page", async ({ page, context }) => {
  await login(page, "rep1");
  await page.goto("/companies");
  await page.getByRole("button", { name: "New company" }).click();
  await dialog(page).getByLabel("Company name").fill("Should not save");
  await context.clearCookies();
  await dialog(page).getByRole("button", { name: "Create company" }).click();
  await expect(page).toHaveURL(/\/login/);
});

test("works on a phone without sideways page scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await login(page, "manager");
  for (const path of ["/dashboard", "/contacts", "/companies", "/pipeline", "/tasks", "/settings"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Tasks" }).click();
  await expect(page).toHaveURL(/\/tasks/);
});

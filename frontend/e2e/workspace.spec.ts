import { expect, test, type Page } from "@playwright/test"

const errors: string[] = []

test.beforeEach(async ({ page }) => {
  errors.length = 0
  page.on("pageerror", (error) => errors.push(error.message))
  await page.goto("/workspace/preview", { waitUntil: "networkidle" })
})

test.afterEach(() => expect(errors).toEqual([]))

const openSubjects = (page: Page) =>
  page
    .getByRole("button", { name: /^Subjects/ })
    .or(page.getByRole("link", { name: /^Subjects/ }))
    .first()
    .click()

test("subject details open from the options menu", async ({ page }) => {
  await openSubjects(page)
  await expect(
    page.getByRole("heading", { name: "Data Structures" })
  ).toBeVisible()
  await page.getByRole("button", { name: "Subject options" }).click()
  await page.getByRole("menuitem", { name: "Details" }).click()
  await expect(
    page.getByRole("heading", { name: "Published result" })
  ).toBeVisible()
})

test("the header search opens a subject", async ({ page }) => {
  await openSubjects(page)
  await expect(page.getByLabel("Filter subjects")).toHaveCount(0)
  await page.getByRole("button", { name: "Search workspace" }).click()
  await page.getByLabel("Search tasks, subjects and notes").fill("Networks")
  await page
    .getByLabel("Search results")
    .getByRole("button", { name: /Computer Networks.*Subject/ })
    .click()
  await expect(
    page.getByRole("heading", { name: "Computer Networks" })
  ).toBeVisible()
})

test("a calendar card opens its details", async ({ page }) => {
  await page.getByRole("button", { name: "Calendar" }).first().click()
  await page.locator("button.cal-event").first().click()
  const details = page.getByRole("dialog")
  await expect(details.getByText(/Weekly on/)).toBeVisible()
  await details.getByRole("button", { name: "Close dialog" }).click()
  await expect(details).toHaveCount(0)
})

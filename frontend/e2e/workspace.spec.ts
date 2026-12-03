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

test("preview says it uses sample data", async ({ page }) => {
  await expect(page.getByText("Explore with sample data")).toBeVisible()
})

test("subject details switch between tabs", async ({ page }) => {
  await openSubjects(page)
  await expect(
    page.getByRole("heading", { name: "Data Structures" })
  ).toBeVisible()
  await page.getByRole("tab", { name: /Grades/ }).click()
  await expect(
    page.getByRole("heading", { name: "Published result" })
  ).toBeVisible()
})

test("subject filter narrows the list", async ({ page }) => {
  await openSubjects(page)
  await page.getByLabel("Filter subjects").fill("Networks")
  const list = page.getByLabel("Subject list")
  await expect(list.getByRole("button")).toHaveCount(1)
  await expect(
    page.getByRole("heading", { name: "Computer Networks" })
  ).toBeVisible()
})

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

test("clicking an empty slot adds a task", async ({ page }) => {
  await page.getByRole("button", { name: "Calendar" }).first().click()
  await page
    .locator(".cal-lane")
    .first()
    .click({ position: { x: 20, y: 200 } })
  const add = page.getByRole("dialog", { name: "Add to calendar" })
  await add.getByRole("tab", { name: "Task" }).click()
  await add.getByLabel("Name").fill("Read chapter four")
  await add.getByRole("button", { name: "Save" }).click()
  await expect(add).toHaveCount(0)
  // The Due strip shows one card a day until it is unfolded.
  const unfold = page.getByRole("button", { name: "Show all due items" })
  if (await unfold.isVisible()) await unfold.click()
  await expect(
    page.getByRole("button", { name: "Read chapter four" })
  ).toBeVisible()
})

test("an exam can be added from the calendar", async ({ page }) => {
  await page.getByRole("button", { name: "Calendar" }).first().click()
  await page.getByRole("button", { name: "Add", exact: true }).click()
  const add = page.getByRole("dialog", { name: "Add to calendar" })
  await add.getByRole("tab", { name: "Exam" }).click()
  await add.getByLabel("Name").fill("Unit test two")
  await add.getByRole("button", { name: "Save" }).click()
  await expect(add).toHaveCount(0)
  await expect(
    page.getByRole("button", { name: /Unit test two/ })
  ).toBeVisible()
})

test("a month view card opens its details", async ({ page }) => {
  await page.getByRole("button", { name: "Calendar" }).first().click()
  await page.getByRole("button", { name: "Month", exact: true }).click()
  await page.locator(".cal-cell .cal-chip.is-class").first().click()
  await expect(page.getByRole("dialog").getByText(/Weekly on/)).toBeVisible()
})

test("month view lists a whole day from +N more", async ({ page }) => {
  await page.getByRole("button", { name: "Calendar" }).first().click()
  await page.getByRole("button", { name: "Month", exact: true }).click()
  await page.locator("button.cal-more").first().click()
  await page.getByRole("dialog").locator(".cal-chip").first().click()
  await expect(
    page.getByRole("dialog").getByRole("button", { name: "Delete" })
  ).toBeVisible()
})

test("a holiday can be added and shows on the calendar", async ({ page }) => {
  await page.getByRole("button", { name: "Calendar" }).first().click()
  await page.getByRole("button", { name: "Add", exact: true }).click()
  const add = page.getByRole("dialog", { name: "Add to calendar" })
  await add.getByRole("tab", { name: "Holiday" }).click()
  await add.getByLabel("Name").fill("College fest")
  await add.getByRole("button", { name: "Save" }).click()
  await expect(add).toHaveCount(0)
  await expect(page.getByRole("button", { name: /College fest/ })).toBeVisible()
})

test("the calendar side rail opens a tasks panel", async ({ page }) => {
  await page.getByRole("button", { name: "Calendar" }).first().click()
  const rail = page.getByRole("complementary", { name: "Quick panel" })
  await rail.getByRole("button", { name: "Tasks" }).click()
  await expect(rail.getByRole("heading", { name: "Tasks" })).toBeVisible()
  await rail.getByRole("button", { name: "Close panel" }).click()
  await expect(rail.getByRole("heading", { name: "Tasks" })).toHaveCount(0)
})

test("the side rail plus opens the apps window", async ({ page }) => {
  await page.getByRole("button", { name: "Calendar" }).first().click()
  await page.getByRole("button", { name: "Connect apps" }).click()
  const apps = page.getByRole("dialog")
  await expect(
    apps.getByRole("heading", { name: "Google Calendar" })
  ).toBeVisible()
  await expect(apps.getByRole("button", { name: "Coming soon" })).toBeDisabled()
})

test("tasks view has lists and sections", async ({ page }) => {
  await page.getByRole("button", { name: "Calendar" }).first().click()
  await page
    .getByRole("group", { name: "Calendar sections" })
    .getByRole("button", { name: "Tasks" })
    .click()
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tasks")
  await page.getByRole("button", { name: "Create new list" }).click()
  const naming = page.getByRole("dialog")
  await naming.getByLabel("Name").fill("Coding club")
  await naming.getByRole("button", { name: "Create list" }).click()
  const section = page.getByLabel("Add a section to Coding club")
  await section.fill("Hack night")
  await section.press("Enter")
  const input = page.getByLabel("Add a task to section Hack night")
  await input.fill("Book the lab")
  await input.press("Enter")
  const list = page.getByRole("region", { name: "Coding club" })
  await expect(list.getByText("Book the lab")).toBeVisible()
  await page.getByRole("button", { name: "Star Book the lab" }).click()
  await page.getByRole("button", { name: "Starred" }).click()
  await expect(page.getByRole("region", { name: "Personal" })).toHaveCount(0)
  await page.getByRole("button", { name: "All tasks" }).click()
  await page.getByRole("checkbox", { name: /Coding club/ }).uncheck()
  await expect(list).toHaveCount(0)
  await page.getByRole("button", { name: "Lists", exact: true }).click()
  await expect(page.getByRole("checkbox", { name: /Coding club/ })).toHaveCount(
    0
  )
  await page.getByRole("button", { name: "Hide lists panel" }).click()
  await page.getByRole("button", { name: "Show lists panel" }).click()
  await page
    .getByRole("group", { name: "Calendar sections" })
    .getByRole("button", { name: "Schedule" })
    .click()
  await expect(
    page.getByRole("button", { name: "Week", exact: true })
  ).toBeVisible()
})

test("the Create menu makes a list and a section", async ({ page }) => {
  await page.getByRole("button", { name: "Calendar" }).first().click()
  await page
    .getByRole("group", { name: "Calendar sections" })
    .getByRole("button", { name: "Tasks" })
    .click()
  for (const [kind, name] of [
    ["list", "Placements"],
    ["section", "Round one"],
  ]) {
    await page.getByRole("button", { name: "Create", exact: true }).click()
    await page.getByRole("button", { name: `New ${kind}`, exact: true }).click()
    const dialog = page.getByRole("dialog")
    await dialog.getByLabel("Name").fill(name)
    if (kind === "section")
      await dialog.getByLabel("In list").selectOption("Personal")
    await dialog.getByRole("button", { name: `Create ${kind}` }).click()
  }
  await expect(page.getByRole("region", { name: "Placements" })).toBeVisible()
  await expect(
    page.getByRole("region", { name: "Personal" }).getByText("Round one")
  ).toBeVisible()
})

test("a task takes subtasks and a description", async ({ page }) => {
  await page.getByRole("button", { name: "Calendar" }).first().click()
  await page
    .getByRole("group", { name: "Calendar sections" })
    .getByRole("button", { name: "Tasks" })
    .click()
  await page.getByRole("button", { name: "Create", exact: true }).click()
  await page.getByRole("button", { name: "New task", exact: true }).click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("Title").fill("Planning")
  await dialog.getByLabel("Description").fill("Before Friday")
  await dialog.getByRole("button", { name: "Save" }).click()
  const list = page.getByRole("region", { name: "Personal" })
  await expect(list.getByText("Before Friday")).toBeVisible()
  await list.getByRole("button", { name: "Add subtask to Planning" }).click()
  const input = list.getByLabel("New subtask of Planning")
  await input.fill("Review backlog")
  await input.press("Enter")
  await expect(
    list.locator(".cal-subtasks").getByText("Review backlog")
  ).toBeVisible()
})

test("the list menu renames and moves a list", async ({ page }) => {
  await page.getByRole("button", { name: "Calendar" }).first().click()
  await page
    .getByRole("group", { name: "Calendar sections" })
    .getByRole("button", { name: "Tasks" })
    .click()
  await page.getByRole("button", { name: "Create new list" }).click()
  await page.getByRole("dialog").getByLabel("Name").fill("Club")
  await page.getByRole("button", { name: "Create list" }).click()
  await page.getByRole("button", { name: "Options for Club" }).click()
  await page.getByRole("button", { name: "Rename list" }).click()
  await page.getByRole("dialog").getByLabel("Name").fill("Robotics")
  await page.getByRole("button", { name: "Save" }).click()
  await page.getByRole("button", { name: "Options for Robotics" }).click()
  await page
    .getByRole("button", { name: "Move list to first position" })
    .click()
  await expect(page.locator(".cal-list h2").first()).toHaveText("Robotics")
})

test("a list can be dragged to a new place", async ({ page }) => {
  await page.getByRole("button", { name: "Calendar" }).first().click()
  await page
    .getByRole("group", { name: "Calendar sections" })
    .getByRole("button", { name: "Tasks" })
    .click()
  const heading = (name: string) =>
    page.locator(".cal-list header.cal-drag", { hasText: name })
  await heading("Data Structures").dragTo(heading("Personal"))
  await expect(page.locator(".cal-list h2").first()).toHaveText(
    "Data Structures"
  )
})

test("finishing a repeating task creates the next one", async ({ page }) => {
  await page.getByRole("button", { name: "Calendar" }).first().click()
  await page
    .getByRole("group", { name: "Calendar sections" })
    .getByRole("button", { name: "Tasks" })
    .click()
  await page.getByRole("button", { name: "Create", exact: true }).click()
  await page.getByRole("button", { name: "New task", exact: true }).click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("Title").fill("Water plants")
  await dialog.getByLabel("Repeat").selectOption("daily")
  await dialog.getByRole("button", { name: "Save" }).click()
  const list = page.getByRole("region", { name: "Personal" })
  await list.getByRole("button", { name: "Complete Water plants" }).click()
  await expect(
    list.getByRole("button", { name: "Complete Water plants" })
  ).toBeVisible()
  await expect(list.getByText("Completed (1)")).toBeVisible()
})

test("a class can be dragged to another day", async ({ page }) => {
  await page.getByRole("button", { name: "Calendar" }).first().click()
  const lanes = page.locator(".cal-lane")
  const card = lanes.nth(0).locator("button.cal-event").last()
  const title = await card.locator("strong").innerText()
  const before = await lanes.nth(5).locator("button.cal-event").count()
  await card.scrollIntoViewIfNeeded()
  const from = (await card.boundingBox())!
  const to = (await lanes.nth(5).boundingBox())!
  await card.dragTo(lanes.nth(5), {
    // Below the 8px resize strip on the card's top edge.
    sourcePosition: { x: 10, y: 14 },
    targetPosition: { x: 10, y: from.y - to.y + 14 },
  })
  await expect(lanes.nth(5).locator("button.cal-event")).toHaveCount(before + 1)
  await expect(lanes.nth(5).getByText(title)).toBeVisible()
})

test("a timetable class can be edited and selected", async ({ page }) => {
  await page.getByRole("button", { name: "Calendar" }).first().click()
  await page
    .getByRole("group", { name: "Calendar sections" })
    .getByRole("button", { name: "Timetable" })
    .click()
  await page.locator(".tt-class").first().click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("Room").fill("Hall 9")
  await dialog.getByRole("button", { name: "Save" }).click()
  await expect(page.locator(".tt-class").first()).toContainText("Hall 9")
  await page.getByRole("button", { name: "Select", exact: true }).click()
  await page.locator(".tt-class").first().click()
  await expect(page.getByText("1 selected")).toBeVisible()
  page.on("dialog", (d) => void d.accept())
  const before = await page.locator(".tt-class").count()
  await page.getByRole("button", { name: "Delete", exact: true }).click()
  await expect(page.locator(".tt-class")).toHaveCount(before - 1)
})

test("a custom table can be created and filled", async ({ page }) => {
  await page.getByRole("button", { name: "Calendar" }).first().click()
  await page
    .getByRole("group", { name: "Calendar sections" })
    .getByRole("button", { name: "Timetable" })
    .click()
  await page.getByRole("button", { name: "New table" }).click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("Name").fill("Exam plan")
  await dialog.getByRole("button", { name: "Create table" }).click()
  await page.getByLabel("Row 1, column 1", { exact: true }).fill("Maths")
  await page.getByRole("button", { name: "Add column" }).click()
  await expect(page.getByLabel("Column 5 name")).toBeVisible()
  await expect(page.getByLabel("Row 1, column 1", { exact: true })).toHaveValue(
    "Maths"
  )
})

test("a class is lengthened by dragging its bottom edge", async ({ page }) => {
  await page.goto("/workspace/preview", { waitUntil: "networkidle" })
  await page
    .getByRole("navigation", { name: "Workspace" })
    .getByRole("button", { name: "Calendar", exact: true })
    .click()
  const card = page.locator(".cal-event.is-class").first()
  await card.scrollIntoViewIfNeeded()
  const before = await card.getAttribute("title")
  const edge = (await card.locator(".cal-resize.is-end").boundingBox())!
  const x = edge.x + edge.width / 2
  const y = edge.y + edge.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, y + 52, { steps: 5 })
  await page.mouse.up()
  await expect(card).not.toHaveAttribute("title", before!)
})

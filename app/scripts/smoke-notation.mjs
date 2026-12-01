import { chromium } from "playwright-core";
import {
  addNodeFromCanvas,
  assertNameSelected,
  waitForNewInspector,
} from "./smoke-helpers.mjs";

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox", "--disable-gpu"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const baseUrl = process.env.BASE_URL || "http://127.0.0.1:4173/";
const errors = [];

page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});

const glyphCount = async (connectionId, tag) =>
  page.locator(`[data-connection-id="${connectionId}"] ${tag}`).count();

const closeInspector = async () => {
  await page.locator(".inspector-popup button[title='Close']").click();
  await page.waitForSelector(".inspector-popup", { state: "detached" });
};

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForSelector(".toolbar");

  // Legacy microcopy in the canvas creation menu.
  await page.mouse.click(500, 300, { button: "right" });
  const menu = page.locator(".canvas-context-menu");
  await menu.waitFor({ state: "visible" });
  for (const label of ["New Entity", "New Relationship", "New Label"]) {
    if ((await menu.getByRole("menuitem", { name: label }).count()) !== 1) {
      throw new Error(`Missing canvas menu item: ${label}`);
    }
  }
  await page.keyboard.press("Escape");

  // A context menu opened near the bottom must stay above the status bar.
  await page.mouse.click(1200, 850, { button: "right" });
  await menu.waitFor({ state: "visible" });
  const menuBox = await menu.boundingBox();
  const statusTop = await page.locator(".status-bar").evaluate((element) =>
    element.getBoundingClientRect().top,
  );
  if (!menuBox || menuBox.y + menuBox.height > statusTop + 0.5) {
    throw new Error(`Canvas menu overlaps the bottom bar: ${JSON.stringify({ menuBox, statusTop })}`);
  }
  await page.keyboard.press("Escape");

  await addNodeFromCanvas(page, "Entity", 420, 420);
  await addNodeFromCanvas(page, "Relationship", 700, 420);
  await addNodeFromCanvas(page, "Entity", 980, 420);

  // Name the entities so connection cards are distinguishable.
  await page.locator(".eer-entity").first().dblclick();
  if ((await page.locator(".inspector-popup legend", { hasText: "Type" }).count()) !== 1) {
    throw new Error("Entity inspector must use the legacy Type heading.");
  }
  if (
    (await page.locator(".inspector-popup .add-node-button", { hasText: "New Attribute" }).count()) !== 1 ||
    (await page.locator(".inspector-popup .add-node-button", { hasText: "Extend" }).count()) !== 1
  ) {
    throw new Error("Entity inspector must use the legacy New Attribute / Extend labels.");
  }
  await page.locator(".inspector-popup label", { hasText: "Name" }).locator("input").fill("Author");
  await page.locator(".inspector-popup label", { hasText: "Name" }).locator("input").press("Enter");
  await closeInspector();
  await page.locator(".eer-entity").nth(1).dblclick();
  await page.locator(".inspector-popup label", { hasText: "Name" }).locator("input").fill("Book");
  await page.locator(".inspector-popup label", { hasText: "Name" }).locator("input").press("Enter");
  await closeInspector();

  // Two connections: 0..1 and 0..N.
  await page.locator(".eer-relationship").dblclick();
  await page.waitForSelector(".add-connection-row select");
  if ((await page.locator(".inspector-popup label", { hasText: "Identifying" }).count()) !== 1) {
    throw new Error("Relationship inspector must use the legacy Identifying label.");
  }
  if ((await page.locator(".inspector-popup option", { hasText: "Select an Entity" }).count()) !== 1) {
    throw new Error("Connection picker must use the legacy Select an Entity label.");
  }
  await page.locator(".add-connection-row select").selectOption({ index: 1 });
  await page.locator(".add-connection-row button", { hasText: "Add Connection" }).click();
  await page.waitForSelector(".connection-card");
  const firstCard = page.locator(".connection-card").nth(0);
  await firstCard.locator("select").nth(0).selectOption("zero");
  await firstCard.locator("select").nth(1).selectOption("one");
  await page.waitForTimeout(100);

  if ((await glyphCount("connection-1", "circle")) !== 1) {
    throw new Error("0..1 must draw one minimum-zero circle.");
  }
  if ((await glyphCount("connection-1", "line")) !== 1) {
    throw new Error("0..1 must draw one maximum-one bar.");
  }

  await page.locator(".add-connection-row select").selectOption({ index: 1 });
  await page.locator(".add-connection-row button", { hasText: "Add Connection" }).click();
  const secondCard = page.locator(".connection-card").nth(1);
  await secondCard.locator("select").nth(0).selectOption("zero");
  await secondCard.locator("select").nth(1).selectOption("many");
  await page.waitForTimeout(100);

  if ((await glyphCount("connection-2", "circle")) !== 1) {
    throw new Error("0..N must draw one minimum-zero circle.");
  }
  if ((await glyphCount("connection-2", "line")) !== 3) {
    throw new Error("0..N must draw only the three crow's-foot lines.");
  }
  await closeInspector();

  // Partial key: unique attribute under a weak entity.
  await page.locator(".eer-entity").first().dblclick();
  await page.locator(".inspector-popup label", { hasText: "Weak" }).locator("input").check();
  const entityInspectorId = await page.locator(".inspector-popup").getAttribute("data-node-id");
  await page.locator(".inspector-popup .add-node-button", { hasText: "New Attribute" }).click();
  await page.waitForSelector(".eer-attribute");
  await waitForNewInspector(page, entityInspectorId);
  const addedName = await assertNameSelected(page, "<New>");
  await page.locator(".inspector-popup label", { hasText: "Partially Unique" }).locator("input").check();
  await page.waitForTimeout(100);
  const partialKey = page.locator(".eer-attribute .eer-node-title.is-partial-key");
  if ((await partialKey.count()) !== 1) {
    throw new Error("Weak-entity key was not marked as a partial key.");
  }
  const decoration = await partialKey.evaluate((element) => {
    const style = getComputedStyle(element);
    return `${style.textDecorationLine} ${style.textDecorationStyle}`;
  });
  if (!decoration.includes("underline") || !decoration.includes("dashed")) {
    throw new Error(`Partial key must be dashed and underlined, got: ${decoration}`);
  }
  const uniqueLabel = await page
    .locator(".inspector-popup label", { hasText: "Partially Unique" })
    .textContent();
  if (!uniqueLabel?.includes("Partially Unique")) {
    throw new Error("Partial-key inspector label was not updated.");
  }
  const parentNameField = page.locator(".inspector-popup [data-autoselect]").first();
  await parentNameField.fill("address");
  await parentNameField.press("Enter");

  // Composite attributes own their children; unchecking Composite deletes them.
  await page
    .locator(".inspector-popup label", { hasText: "Composite" })
    .locator("input")
    .check();
  const parentAttributeId = await page.locator(".inspector-popup").getAttribute("data-node-id");
  await page.locator(".inspector-popup .add-node-button", { hasText: "New Attribute" }).click();
  await page.waitForFunction(() => document.querySelectorAll(".eer-attribute").length === 2);
  await waitForNewInspector(page, parentAttributeId);
  const childName = await assertNameSelected(page, "<New>");
  await closeInspector();

  await page.locator(".eer-attribute").first().dblclick();
  await page
    .locator(".inspector-popup label", { hasText: "Composite" })
    .locator("input")
    .uncheck();
  await page.waitForFunction(() => document.querySelectorAll(".eer-attribute").length === 1);
  await page.getByTitle("Undo (Ctrl/Cmd+Z)").click();
  await page.waitForFunction(() => document.querySelectorAll(".eer-attribute").length === 2);

  // Add Attribute to Parent creates a sibling and opens its inspector.
  const beforeSibling = await page.locator(".eer-attribute").count();
  const currentAttributeId = await page.locator(".inspector-popup").getAttribute("data-node-id");
  await page
    .locator(".inspector-popup .add-node-button", { hasText: "Add Attribute to Parent" })
    .click();
  await page.waitForFunction(
    (count) => document.querySelectorAll(".eer-attribute").length === count + 1,
    beforeSibling,
  );
  await waitForNewInspector(page, currentAttributeId);
  const siblingName = await assertNameSelected(page, "<New>");

  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Notation/editing smoke passed", {
    zeroOne: { circles: 1, lines: 1 },
    zeroMany: { circles: 1, lines: 3 },
    partialKey: decoration,
    addedName,
    childName,
    siblingName,
    compositeCascade: "restored by undo",
    addAttributeToParent: "opened sibling inspector",
  });
} finally {
  await browser.close();
}

import { chromium } from "playwright-core";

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

const transformOf = (id) =>
  page.locator(`.react-flow__node[data-id="${id}"]`).evaluate((element) => element.style.transform);

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "+ Entity" }).first().click();
  await page.waitForSelector(".eer-entity");
  await page.locator(".add-group button", { hasText: "Relationship" }).click();
  await page.waitForSelector(".eer-relationship");

  await page.locator(".eer-relationship").dblclick();
  await page.waitForSelector(".add-connection-row select");
  await page.locator(".add-connection-row select").selectOption({ index: 1 });
  await page.locator(".add-connection-row button", { hasText: "Add" }).click();
  await page.waitForSelector(".connection-card");
  await page.locator(".inspector-popup button", { hasText: "+ Attribute" }).click();
  await page.waitForSelector(".eer-attribute");

  await page.keyboard.press("Escape");

  const entityBefore = await transformOf("entity-1");
  const relationshipBefore = await transformOf("relationship-1");
  const attributeBefore = await transformOf("attribute-1");

  const box = await page.locator(".eer-relationship").boundingBox();
  if (!box) throw new Error("No relationship box");
  await page.keyboard.down("Control");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2 + 70, { steps: 10 });
  await page.mouse.up();
  await page.keyboard.up("Control");
  await page.waitForTimeout(150);

  const entityAfter = await transformOf("entity-1");
  const relationshipAfter = await transformOf("relationship-1");
  const attributeAfter = await transformOf("attribute-1");

  if (relationshipAfter === relationshipBefore) throw new Error("Relationship did not move");
  if (entityAfter === entityBefore) throw new Error("Ctrl+drag did not move the entity neighbor");
  if (attributeAfter === attributeBefore) throw new Error("Ctrl+drag did not move the attribute neighbor");

  await page.getByTitle("Undo (Ctrl/Cmd+Z)").click();
  const entityUndone = await transformOf("entity-1");
  if (entityUndone !== entityBefore) throw new Error("Undo did not restore neighbors");

  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Neighbor drag test passed", { entityBefore, entityAfter, attributeBefore, attributeAfter });
} finally {
  await browser.close();
}

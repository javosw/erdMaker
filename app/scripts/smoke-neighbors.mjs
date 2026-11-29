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

const ctrlDrag = async (selector, dx, dy) => {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`No box for ${selector}`);
  await page.keyboard.down("Control");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + dx, box.y + box.height / 2 + dy, {
    steps: 10,
  });
  await page.mouse.up();
  await page.keyboard.up("Control");
  await page.waitForTimeout(150);
};

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.locator(".empty-state button").first().click();
  await page.waitForSelector(".eer-entity");
  await page.locator(".add-group button", { hasText: "Relationship" }).click();
  await page.waitForSelector(".eer-relationship");

  // Relationship connection and one attribute owned by the relationship.
  await page.locator(".eer-relationship").dblclick();
  await page.waitForSelector(".add-connection-row select");
  await page.locator(".add-connection-row select").selectOption({ index: 1 });
  await page.locator(".add-connection-row button", { hasText: "Add" }).click();
  await page.waitForSelector(".connection-card");
  await page.locator(".inspector-popup .add-node-button", { hasText: "Attribute" }).click();
  await page.waitForSelector(".eer-attribute");
  await page.locator(".inspector-popup button[title='Close']").click();

  // Entity attribute, then nested composite child attribute.
  await page.locator(".eer-entity").first().dblclick();
  await page.waitForSelector(".inspector-popup");
  await page.locator(".inspector-popup .add-node-button", { hasText: "Attribute" }).click();
  await page.waitForTimeout(150);
  await page.locator(".inspector-popup button[title='Close']").click();

  await page.locator('.react-flow__node[data-id="attribute-2"] .eer-attribute').dblclick();
  await page.waitForSelector(".inspector-popup");
  await page
    .locator(".inspector-popup label", { hasText: "Composite" })
    .locator("input")
    .check();
  await page.locator(".inspector-popup .add-node-button", { hasText: "Child attribute" }).click();
  await page.waitForTimeout(150);
  await page.locator(".inspector-popup button[title='Close']").click();
  await page.keyboard.press("Escape");

  const before = {
    entity: await transformOf("entity-1"),
    relationship: await transformOf("relationship-1"),
    relationshipAttribute: await transformOf("attribute-1"),
    entityAttribute: await transformOf("attribute-2"),
    nestedAttribute: await transformOf("attribute-3"),
  };

  await ctrlDrag(".eer-entity", 110, 55);
  const afterEntity = {
    entity: await transformOf("entity-1"),
    relationship: await transformOf("relationship-1"),
    relationshipAttribute: await transformOf("attribute-1"),
    entityAttribute: await transformOf("attribute-2"),
    nestedAttribute: await transformOf("attribute-3"),
  };

  if (afterEntity.entity === before.entity) throw new Error("Entity did not move");
  if (afterEntity.entityAttribute === before.entityAttribute) {
    throw new Error("Entity attribute did not move");
  }
  if (afterEntity.nestedAttribute === before.nestedAttribute) {
    throw new Error("Nested entity attribute did not move");
  }
  if (afterEntity.relationship !== before.relationship) {
    throw new Error("Ctrl+drag moved the connected relationship");
  }
  if (afterEntity.relationshipAttribute !== before.relationshipAttribute) {
    throw new Error("Ctrl+drag moved the relationship attribute");
  }

  await page.getByTitle("Undo (Ctrl/Cmd+Z)").click();
  await page.waitForTimeout(150);
  const undoneEntity = {
    entity: await transformOf("entity-1"),
    entityAttribute: await transformOf("attribute-2"),
    nestedAttribute: await transformOf("attribute-3"),
  };
  if (
    undoneEntity.entity !== before.entity ||
    undoneEntity.entityAttribute !== before.entityAttribute ||
    undoneEntity.nestedAttribute !== before.nestedAttribute
  ) {
    throw new Error("Undo did not restore the entity attribute cluster");
  }

  await ctrlDrag(".eer-relationship", 110, 55);
  const afterRelationship = {
    entity: await transformOf("entity-1"),
    relationship: await transformOf("relationship-1"),
    relationshipAttribute: await transformOf("attribute-1"),
    entityAttribute: await transformOf("attribute-2"),
    nestedAttribute: await transformOf("attribute-3"),
  };

  if (afterRelationship.relationship === before.relationship) {
    throw new Error("Relationship did not move");
  }
  if (afterRelationship.relationshipAttribute === before.relationshipAttribute) {
    throw new Error("Relationship attribute did not move");
  }
  if (afterRelationship.entity !== before.entity) {
    throw new Error("Ctrl+drag moved the connected entity");
  }
  if (afterRelationship.entityAttribute !== before.entityAttribute) {
    throw new Error("Ctrl+drag moved the entity attribute");
  }
  if (afterRelationship.nestedAttribute !== before.nestedAttribute) {
    throw new Error("Ctrl+drag moved the nested entity attribute");
  }

  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Coherent Ctrl+drag passed", {
    entityAttributes: 2,
    relationshipAttributes: 1,
  });
} finally {
  await browser.close();
}

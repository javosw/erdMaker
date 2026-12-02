import { chromium } from "playwright-core";
import { addNodeFromCanvas } from "./smoke-helpers.mjs";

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

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.waitForSelector(".toolbar");

  await addNodeFromCanvas(page, "Entity", 600, 400);
  await page.locator(".eer-entity").dblclick();
  await page.waitForSelector(".inspector-popup");

  await page.locator(".inspector-popup .add-node-button", { hasText: "New Attribute" }).click();
  await page.waitForSelector(".eer-attribute");
  await page.locator(".inspector-popup .inspector-kicker", { hasText: "Attribute" }).waitFor();
  await page.locator(".inspector-popup button[title='Close']").click();

  await page.locator(".eer-entity").dblclick();
  await page.waitForSelector(".inspector-popup");
  await page.locator(".inspector-popup .add-node-button", { hasText: "Extend" }).click();
  await page.waitForSelector(".eer-extension");
  await page.locator(".inspector-popup .inspector-kicker", { hasText: "Extension" }).waitFor();
  const extensionType = page
    .locator(".inspector-popup label", { hasText: "Type" })
    .locator("select")
    .first();
  if ((await extensionType.inputValue()) !== "undefined") {
    throw new Error("A new extension must not preselect a type.");
  }
  if (!(await extensionType.locator('option[value="undefined"]').isDisabled())) {
    throw new Error("The Select Type placeholder must be disabled.");
  }
  if ((await page.locator(".inspector-popup label", { hasText: "Participation" }).count()) !== 0) {
    throw new Error("Participation must stay hidden until a type is chosen.");
  }
  if ((await page.locator(".inspector-popup .inline-check").count()) !== 0) {
    throw new Error("Child entities must stay hidden until a type is chosen.");
  }
  if ((await page.locator(".eer-extension-title").first().textContent()) !== "") {
    throw new Error("An untyped extension circle must be empty.");
  }
  await page.locator(".inspector-popup button[title='Close']").click();

  await page.locator(".eer-entity").dblclick();
  await page.waitForSelector(".inspector-popup");
  await page.locator(".inspector-popup .add-node-button", { hasText: "Extend" }).click();
  await page.waitForFunction(() => document.querySelectorAll(".eer-extension").length === 2);
  await page.locator(".inspector-popup .inspector-kicker", { hasText: "Extension" }).waitFor();
  await page.waitForTimeout(400);

  const positions = await page.evaluate(() => {
    const stored = localStorage.getItem("erdmaker.offline.workspace.v1");
    const document = stored ? JSON.parse(stored).document : null;
    const byId = Object.fromEntries(
      (document?.nodes ?? []).map((node) => [node.id, { x: node.x, y: node.y }]),
    );
    return {
      entity: byId["entity-1"],
      attribute: byId["attribute-1"],
      extension1: byId["extension-1"],
      extension2: byId["extension-2"],
    };
  });

  if (!positions.entity || !positions.attribute || !positions.extension1 || !positions.extension2) {
    throw new Error(`Missing nodes after placement: ${JSON.stringify(positions)}`);
  }

  const near = (actual, expected) => Math.abs(actual - expected) < 3;
  if (
    !near(positions.attribute.x, positions.entity.x) ||
    !near(positions.attribute.y, positions.entity.y - 110)
  ) {
    throw new Error(`Attribute placement changed: ${JSON.stringify(positions)}`);
  }
  if (
    !near(positions.extension1.x, positions.entity.x + 106.07) ||
    !near(positions.extension1.y, positions.entity.y - 77.78)
  ) {
    throw new Error(`First extension did not share the radial sequence: ${JSON.stringify(positions)}`);
  }
  if (
    !near(positions.extension2.x, positions.entity.x + 150) ||
    !near(positions.extension2.y, positions.entity.y)
  ) {
    throw new Error(`Second extension did not advance clockwise: ${JSON.stringify(positions)}`);
  }

  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Extension placement passed", positions);
} finally {
  await browser.close();
}

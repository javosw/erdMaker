import { chromium } from "playwright-core";

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox"],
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
  await page.getByRole("button", { name: "+ Entity" }).first().click();
  await page.waitForSelector(".eer-entity");
  await page.locator(".eer-entity").dblclick();
  await page.waitForSelector(".inspector-popup");

  const before = await page.locator(".inspector-popup").boundingBox();
  const header = await page.locator(".inspector-drag-handle").boundingBox();
  if (!before || !header) throw new Error("Inspector is not visible.");
  await page.mouse.move(header.x + 40, header.y + 20);
  await page.mouse.down();
  await page.mouse.move(header.x + 120, header.y + 60, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(150);

  const after = await page.locator(".inspector-popup").boundingBox();
  if (!after || Math.abs(after.x - before.x) < 20) {
    throw new Error("Inspector drag did not move the popup.");
  }

  await page.locator(".inspector-popup .add-node-button", { hasText: "Attribute" }).click();
  await page.waitForTimeout(80);
  await page.locator(".inspector-popup .add-node-button", { hasText: "Attribute" }).click();
  await page.waitForTimeout(150);

  const attributes = await page.locator(".eer-attribute").count();
  const inspectorTitle = await page.locator(".inspector-head strong").first().textContent();
  if (attributes !== 2) throw new Error(`Expected 2 attributes, got ${attributes}.`);
  if (inspectorTitle !== "Entity") {
    throw new Error(`Inspector should stay on the parent entity, got ${inspectorTitle}.`);
  }

  await page.getByRole("button", { name: "Theme" }).click();
  await page.getByRole("button", { name: /Aero Compact Dark/ }).first().click();
  const canvas = await page.locator(".app").evaluate((element) =>
    getComputedStyle(element).getPropertyValue("--erd-canvas").trim(),
  );
  if (canvas !== "#0e1c22") throw new Error(`Diagram theme failed: ${canvas}.`);
  await page.locator(".theme-dialog button", { hasText: "Done" }).click();

  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Inspector/theme smoke passed", { attributes, inspectorTitle, canvas });
} finally {
  await browser.close();
}

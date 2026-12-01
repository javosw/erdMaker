import { chromium } from "playwright-core";
import {
  addNodeFromCanvas,
  assertNameSelected,
  waitForNewInspector,
} from "./smoke-helpers.mjs";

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
  await addNodeFromCanvas(page, "Entity", 600, 400, { keepInspector: true });
  await page.locator(".inspector-popup .inspector-kicker", { hasText: "Entity" }).waitFor();
  const initialName = await assertNameSelected(page, "<New>");
  if ((await page.locator(".inspector-popup button", { hasText: "Duplicate" }).count()) !== 0) {
    throw new Error("The inspector still has a Duplicate button.");
  }
  await page.locator(".inspector-popup button[title='Close']").click();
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

  const entityInspectorId = await page.locator(".inspector-popup").getAttribute("data-node-id");
  const confirmStart = Date.now();
  await page.locator(".inspector-popup .add-node-button", { hasText: "New Attribute" }).click();
  const confirmed = await page.locator(".inspector-popup .add-node-button.is-confirmed").count();
  if (confirmed !== 1) throw new Error("The add button did not confirm in place.");
  await page.waitForFunction(
    () => !document.querySelector(".inspector-popup .add-node-button.is-confirmed"),
    undefined,
    { timeout: 2000 },
  );
  const confirmMs = Date.now() - confirmStart;
  if (confirmMs < 150 || confirmMs > 700) {
    throw new Error(`Unexpected add-button confirmation duration: ${confirmMs} ms.`);
  }
  await waitForNewInspector(page, entityInspectorId);
  let inspectorTitle = await page.locator(".inspector-head .inspector-kicker").textContent();
  if (inspectorTitle !== "Attribute") {
    throw new Error(`Inspector should open the new attribute, got ${inspectorTitle}.`);
  }
  const firstName = await assertNameSelected(page, "<New>");

  await page.locator(".inspector-popup button[title='Close']").click();
  await page.locator(".eer-entity").dblclick();
  await page.waitForSelector(".inspector-popup");
  const secondEntityInspectorId = await page.locator(".inspector-popup").getAttribute("data-node-id");
  await page.locator(".inspector-popup .add-node-button", { hasText: "New Attribute" }).click();
  await waitForNewInspector(page, secondEntityInspectorId);

  const attributes = await page.locator(".eer-attribute").count();
  inspectorTitle = await page.locator(".inspector-head .inspector-kicker").textContent();
  if (attributes !== 2) throw new Error(`Expected 2 attributes, got ${attributes}.`);
  if (inspectorTitle !== "Attribute") {
    throw new Error(`Inspector should follow the second attribute, got ${inspectorTitle}.`);
  }
  const secondName = await assertNameSelected(page, "<New>");

  await page.locator(".inspector-popup button[title='Close']").click();
  await page.getByRole("button", { name: "Theme" }).click();
  await page.getByRole("button", { name: /Classic\b/ }).first().click();
  const canvas = await page.locator(".app").evaluate((element) =>
    getComputedStyle(element).getPropertyValue("--erd-canvas").trim(),
  );
  if (canvas !== "#ffffff") throw new Error(`Diagram theme failed: ${canvas}.`);
  await page.locator(".theme-dialog button", { hasText: "Done" }).click();

  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Inspector/theme smoke passed", {
    attributes,
    inspectorTitle,
    initialName,
    firstName,
    secondName,
    confirmMs,
    canvas,
  });
} finally {
  await browser.close();
}

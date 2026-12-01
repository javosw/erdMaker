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

const popupState = () =>
  page.locator(".inspector-popup").evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      top: rect.top,
      bottom: rect.bottom,
      height: rect.height,
      maxHeight: Number.parseFloat(style.maxHeight),
      scrollHeight: element.scrollHeight,
      clientHeight: element.clientHeight,
      viewportHeight: window.innerHeight,
      statusTop:
        document.querySelector(".status-bar")?.getBoundingClientRect().top ??
        window.innerHeight,
    };
  });

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.waitForSelector(".toolbar");

  await addNodeFromCanvas(page, "Entity", 400, 300);
  await addNodeFromCanvas(page, "Relationship", 700, 780);

  await page.locator(".eer-relationship").dblclick();
  await page.waitForSelector(".inspector-popup");
  await page.locator(".add-connection-row select").selectOption({ index: 1 });
  await page.locator(".add-connection-row button", { hasText: "Add Connection" }).click();
  await page.waitForTimeout(150);

  const low = await popupState();
  if (low.bottom > low.statusTop + 0.5) {
    throw new Error(`The inspector overlaps the bottom bar: ${JSON.stringify(low)}`);
  }
  if (low.maxHeight > 620 || low.maxHeight >= low.viewportHeight) {
    throw new Error(`The inspector did not clamp its height: ${JSON.stringify(low)}`);
  }
  if (low.scrollHeight <= low.clientHeight) {
    throw new Error(`The low inspector should scroll: ${JSON.stringify(low)}`);
  }

  await page.locator(".inspector-popup").evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  const deleteBox = await page.locator(".inspector-popup .button.danger").boundingBox();
  if (!deleteBox || deleteBox.y + deleteBox.height > low.statusTop) {
    throw new Error(`The bottom inspector controls are unreachable: ${JSON.stringify(deleteBox)}`);
  }

  await page.setViewportSize({ width: 1440, height: 700 });
  await page.waitForTimeout(200);
  const resized = await popupState();
  if (resized.bottom > resized.statusTop + 0.5) {
    throw new Error(`The inspector overlaps the bottom bar after resize: ${JSON.stringify(resized)}`);
  }

  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Low inspector passed", { low, resized });
} finally {
  await browser.close();
}

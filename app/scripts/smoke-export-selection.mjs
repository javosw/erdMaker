import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";

const browser = await chromium.launch({ executablePath: "/usr/bin/chromium", headless: true, args: ["--no-sandbox"] });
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
  await page.locator(".add-group button", { hasText: "Relationship" }).click();
  await page.waitForSelector(".eer-relationship");
  await page.locator(".eer-entity").click();
  await page.locator(".eer-relationship").click({ modifiers: ["Shift"] });
  await page.waitForTimeout(100);

  const downloadPromise = page.waitForEvent("download", { timeout: 15000 });
  await page.getByRole("button", { name: "Export" }).click();
  await page.getByRole("menuitem", { name: /PNG — selection/ }).click();
  const download = await downloadPromise;
  const path = "/tmp/erdmaker-selection.png";
  await download.saveAs(path);
  const buffer = await readFile(path);
  if (buffer.readUInt32BE(0) !== 0x89504e47) throw new Error("Not a PNG");
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  if (width <= 0 || height <= 0) throw new Error("Invalid PNG dimensions");
  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Selection export passed", { file: download.suggestedFilename(), width, height });
} finally {
  await browser.close();
}

import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
import { addNodeFromCanvas } from "./smoke-helpers.mjs";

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
  await addNodeFromCanvas(page, "Entity", 600, 400);
  await addNodeFromCanvas(page, "Relationship", 850, 400);

  await page.locator(".eer-relationship").dblclick();
  await page.waitForSelector(".add-connection-row select");
  await page.locator(".add-connection-row select").selectOption({ index: 1 });
  await page.locator(".add-connection-row button", { hasText: "Add Connection" }).click();
  await page.waitForSelector(".connection-card");
  await page.locator(".inspector-popup button[title='Close']").click();
  await page.waitForTimeout(120);

  await page.locator(".eer-entity").click();
  await page.locator(".eer-relationship").click({ modifiers: ["Control"] });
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
  const haloPixels = await page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let halo = 0;
    for (let index = 0; index < data.length; index += 4) {
      if (data[index] === 37 && data[index + 1] === 99 && data[index + 2] === 235) {
        halo += 1;
      }
    }
    return halo;
  }, buffer.toString("base64"));
  if (haloPixels !== 0) {
    throw new Error(`The selection export contains connection-halo pixels: ${haloPixels}`);
  }
  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Selection export passed", {
    file: download.suggestedFilename(),
    width,
    height,
    haloPixels,
  });
} finally {
  await browser.close();
}

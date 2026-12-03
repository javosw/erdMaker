import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
import { addNodeFromCanvas } from "./smoke-helpers.mjs";

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox", "--disable-gpu"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const baseUrl = process.env.BASE_URL || "http://127.0.0.1:4173/";
const errors = [];

page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForSelector(".toolbar");

  await addNodeFromCanvas(page, "Entity", 500, 400);
  await addNodeFromCanvas(page, "Relationship", 800, 400);
  await addNodeFromCanvas(page, "Label", 600, 520);

  // Add a connection so the export also has to hide the line halo path.
  await page.locator(".eer-relationship").dblclick();
  await page.waitForSelector(".add-connection-row select");
  await page.locator(".add-connection-row select").selectOption({ index: 1 });
  await page.locator(".add-connection-row button", { hasText: "Add Connection" }).click();
  await page.waitForSelector(".connection-card");
  await page.locator(".inspector-popup button[title='Close']").click();
  await page.waitForTimeout(120);

  await page.locator(".eer-entity").click();
  await page.locator(".eer-relationship").click({ modifiers: ["Control"] });
  await page.locator(".eer-label").click({ modifiers: ["Control"] });
  await page.waitForTimeout(100);

  const selectedBefore = await page.locator(".react-flow__node.selected").count();
  if (selectedBefore !== 3) {
    throw new Error(`Expected three selected nodes before export, found ${selectedBefore}.`);
  }

  const downloadPromise = page.waitForEvent("download", { timeout: 15000 });
  await page.getByRole("button", { name: "File", exact: true }).click();
  await page.getByRole("menuitem", { name: /Export whole diagram as PNG/ }).click();
  const download = await downloadPromise;
  const path = "/tmp/erdmaker-full-export.png";
  await download.saveAs(path);
  const buffer = await readFile(path);
  if (buffer.readUInt32BE(0) !== 0x89504e47) throw new Error("Not a PNG");

  // Classic selection (#d62839) and connection halo (#2563eb) must not be baked
  // into a whole-diagram export. The selection stays in the store.
  const scan = await page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let selection = 0;
    let halo = 0;
    let entityFill = 0;
    let relationshipFill = 0;
    for (let index = 0; index < data.length; index += 4) {
      const red = data[index];
      const green = data[index + 1];
      const blue = data[index + 2];
      if (red === 214 && green === 40 && blue === 57) selection += 1;
      if (red === 37 && green === 99 && blue === 235) halo += 1;
      if (red === 255 && green === 221 && blue === 145) entityFill += 1;
      if (red === 148 && green === 223 && blue === 234) relationshipFill += 1;
    }
    return {
      width: canvas.width,
      height: canvas.height,
      selection,
      halo,
      entityFill,
      relationshipFill,
    };
  }, buffer.toString("base64"));

  if (scan.selection !== 0) {
    throw new Error(`The full export contains selection-colour pixels: ${scan.selection}`);
  }
  if (scan.halo !== 0) {
    throw new Error(`The full export contains hover-halo pixels: ${scan.halo}`);
  }
  if (scan.entityFill === 0 || scan.relationshipFill === 0) {
    throw new Error("The exported diagram is missing its node fills.");
  }

  const selectedAfter = await page.locator(".react-flow__node.selected").count();
  if (selectedAfter !== 3) {
    throw new Error(`Export cleared the editor selection: ${selectedAfter}`);
  }
  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Whole-diagram export passed", {
    file: download.suggestedFilename(),
    width: scan.width,
    height: scan.height,
    selectionPixels: scan.selection,
    haloPixels: scan.halo,
    selectionPreserved: selectedAfter,
  });
} finally {
  await browser.close();
}

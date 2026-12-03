import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
import { addNodeFromCanvas } from "./smoke-helpers.mjs";

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox", "--disable-gpu"],
});
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  acceptDownloads: true,
});
const baseUrl = process.env.BASE_URL || "http://127.0.0.1:4173/";
const errors = [];

page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});

const classic = {
  selection: [214, 40, 57],
  halo: [37, 99, 235],
  edge: [37, 43, 54],
  entityStroke: [138, 90, 0],
  relationshipStroke: [21, 94, 117],
  labelStroke: [71, 85, 105],
  uiText: [15, 23, 42],
  entityFill: [255, 221, 145],
  relationshipFill: [148, 223, 234],
  attributeFill: [255, 155, 142],
  attributeStroke: [127, 29, 29],
};

const scanPng = (buffer) =>
  page.evaluate(
    async ({ base64, colors }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0);
      const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
      const counts = Object.fromEntries(Object.keys(colors).map((key) => [key, 0]));
      let minX = canvas.width;
      let minY = canvas.height;
      let maxX = -1;
      let maxY = -1;
      for (let index = 0; index < data.length; index += 4) {
        const red = data[index];
        const green = data[index + 1];
        const blue = data[index + 2];
        for (const [key, color] of Object.entries(colors)) {
          if (red === color[0] && green === color[1] && blue === color[2]) {
            counts[key] += 1;
          }
        }
        if (red !== 255 || green !== 255 || blue !== 255) {
          const pixel = index / 4;
          const x = pixel % canvas.width;
          const y = Math.floor(pixel / canvas.width);
          minX = Math.min(minX, x);
          minY = Math.min(minY, y);
          maxX = Math.max(maxX, x);
          maxY = Math.max(maxY, y);
        }
      }
      return {
        width: canvas.width,
        height: canvas.height,
        counts,
        content:
          maxX < 0
            ? null
            : {
                left: minX,
                top: minY,
                right: canvas.width - 1 - maxX,
                bottom: canvas.height - 1 - maxY,
              },
      };
    },
    { base64: buffer.toString("base64"), colors: classic },
  );

const exportSelection = async (file) => {
  await page.waitForTimeout(250);
  const downloadPromise = page.waitForEvent("download", { timeout: 15000 });
  await page.getByRole("button", { name: "File", exact: true }).click();
  await page.getByRole("menuitem", { name: /PNG — selection/ }).click();
  const download = await downloadPromise;
  const path = `/tmp/${file}.png`;
  await download.saveAs(path);
  const buffer = await readFile(path);
  if (buffer.readUInt32BE(0) !== 0x89504e47) throw new Error("Not a PNG");
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  if (width <= 0 || height <= 0) throw new Error("Invalid PNG dimensions");
  return { path, width, height, scan: await scanPng(buffer) };
};

const expectZero = (scan, key, label) => {
  if (scan.counts[key] !== 0) {
    throw new Error(`${label}: expected 0 ${key} pixels, got ${scan.counts[key]}`);
  }
};

const expectPositive = (scan, key, label) => {
  if (scan.counts[key] <= 0) {
    throw new Error(`${label}: expected ${key} pixels, got ${scan.counts[key]}`);
  }
};

const expectMargins = (scan, label) => {
  if (!scan.content) throw new Error(`${label}: the export is empty`);
  const margin = Math.min(
    scan.content.left,
    scan.content.top,
    scan.content.right,
    scan.content.bottom,
  );
  if (margin < 80) {
    throw new Error(`${label}: fixed export padding is missing (${margin}px)`);
  }
};

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "networkidle" });

  await addNodeFromCanvas(page, "Entity", 500, 400);
  await page.locator(".eer-entity").dblclick();
  await page.locator(".inspector-popup .add-node-button", { hasText: "New Attribute" }).click();
  await page.waitForSelector(".eer-attribute");
  await page.locator(".inspector-popup button[title='Close']").click();
  await page.waitForTimeout(120);

  await addNodeFromCanvas(page, "Relationship", 900, 400);
  await addNodeFromCanvas(page, "Label", 700, 250);

  await page.locator(".eer-relationship").dblclick();
  await page.waitForSelector(".add-connection-row select");
  await page.locator(".add-connection-row select").selectOption({ index: 1 });
  await page.locator(".add-connection-row button", { hasText: "Add Connection" }).click();
  await page.waitForSelector(".connection-card");
  const connectionSelects = page.locator(".connection-card select");
  await connectionSelects.nth(0).selectOption({ label: "Zero" });
  await connectionSelects.nth(1).selectOption({ label: "Many" });
  await page
    .locator(".connection-card label", { hasText: "Role" })
    .locator("input")
    .fill("works");
  await page.locator(".inspector-popup button[title='Close']").click();
  await page.waitForTimeout(150);
  if ((await page.locator(".eer-edge-label").innerText()).trim() !== "works") {
    throw new Error("The test connection did not render its role label.");
  }
  if ((await page.locator(".eer-cardinality g > *").count()) === 0) {
    throw new Error("The test connection did not render its cardinality glyph.");
  }

  // 1. A single selected entity must not drag its attribute or relationship
  // lines (and their labels) into the export, and it must keep normal borders.
  await page.locator(".eer-entity").click();
  if ((await page.locator(".react-flow__node.selected").count()) !== 1) {
    throw new Error("Expected exactly the entity to be selected.");
  }
  const entityExport = await exportSelection("erdmaker-selection-entity");
  expectZero(entityExport.scan, "selection", "entity-only export");
  expectZero(entityExport.scan, "halo", "entity-only export");
  expectZero(entityExport.scan, "edge", "entity-only export");
  expectZero(entityExport.scan, "uiText", "entity-only export");
  expectZero(entityExport.scan, "relationshipFill", "entity-only export");
  expectZero(entityExport.scan, "attributeFill", "entity-only export");
  expectZero(entityExport.scan, "attributeStroke", "entity-only export");
  expectZero(entityExport.scan, "labelStroke", "entity-only export");
  expectPositive(entityExport.scan, "entityFill", "entity-only export");
  expectPositive(entityExport.scan, "entityStroke", "entity-only export");
  expectMargins(entityExport.scan, "entity-only export");
  if ((await page.locator(".react-flow__node.selected").count()) !== 1) {
    throw new Error("The selection export cleared the editor selection.");
  }

  // 2. Selecting both endpoints keeps the connection, its role label and its
  // cardinality, but still uses the normal border colours.
  await page.locator(".eer-entity").click();
  await page.locator(".eer-relationship").click({ modifiers: ["Control"] });
  if ((await page.locator(".react-flow__node.selected").count()) !== 2) {
    throw new Error("Expected the entity and relationship to be selected.");
  }
  const connectedExport = await exportSelection("erdmaker-selection-connected");
  expectZero(connectedExport.scan, "selection", "connected export");
  expectZero(connectedExport.scan, "halo", "connected export");
  expectPositive(connectedExport.scan, "edge", "connected export");
  expectPositive(connectedExport.scan, "entityStroke", "connected export");
  expectPositive(connectedExport.scan, "relationshipStroke", "connected export");
  expectPositive(connectedExport.scan, "relationshipFill", "connected export");
  expectPositive(connectedExport.scan, "uiText", "connected export");
  expectZero(connectedExport.scan, "attributeFill", "connected export");
  expectZero(connectedExport.scan, "labelStroke", "connected export");
  expectMargins(connectedExport.scan, "connected export");
  if ((await page.locator(".react-flow__node.selected").count()) !== 2) {
    throw new Error("The connected selection export cleared the editor selection.");
  }

  // 3. A selected label must not export its selection border or resize wedge.
  await page.locator(".eer-label").click();
  if ((await page.locator(".react-flow__node.selected").count()) !== 1) {
    throw new Error("Expected exactly the label to be selected.");
  }
  const labelExport = await exportSelection("erdmaker-selection-label");
  expectZero(labelExport.scan, "selection", "label export");
  expectZero(labelExport.scan, "halo", "label export");
  expectZero(labelExport.scan, "edge", "label export");
  expectZero(labelExport.scan, "uiText", "label export");
  expectZero(labelExport.scan, "relationshipFill", "label export");
  expectZero(labelExport.scan, "attributeFill", "label export");
  expectPositive(labelExport.scan, "labelStroke", "label export");
  expectMargins(labelExport.scan, "label export");
  if ((await page.locator(".react-flow__node.selected").count()) !== 1) {
    throw new Error("The label selection export cleared the editor selection.");
  }

  // 4. A selected connection exports its two endpoints and the connection.
  const connectionEdge = page
    .locator('.react-flow__edge[data-id^="relationship-"] .react-flow__edge-path')
    .first();
  const connectionBox = await connectionEdge.boundingBox();
  if (!connectionBox) throw new Error("No connection path to click.");
  await page.mouse.click(
    connectionBox.x + connectionBox.width / 2,
    connectionBox.y + connectionBox.height / 2,
  );
  await page.waitForTimeout(150);
  if (!(await page.locator(".status-bar").innerText()).includes("1 connection selected")) {
    throw new Error("The connection was not selected.");
  }
  const connectionExport = await exportSelection("erdmaker-selection-connection");
  expectZero(connectionExport.scan, "selection", "connection export");
  expectZero(connectionExport.scan, "halo", "connection export");
  expectPositive(connectionExport.scan, "edge", "connection export");
  expectPositive(connectionExport.scan, "entityStroke", "connection export");
  expectPositive(connectionExport.scan, "relationshipStroke", "connection export");
  expectPositive(connectionExport.scan, "relationshipFill", "connection export");
  expectPositive(connectionExport.scan, "uiText", "connection export");
  expectZero(connectionExport.scan, "attributeFill", "connection export");
  expectZero(connectionExport.scan, "labelStroke", "connection export");
  expectMargins(connectionExport.scan, "connection export");
  if (!(await page.locator(".status-bar").innerText()).includes("1 connection selected")) {
    throw new Error("The connection selection export cleared the editor selection.");
  }

  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Selection export passed", {
    entity: entityExport.width,
    connected: connectedExport.width,
    label: labelExport.width,
    connection: connectionExport.width,
  });
} finally {
  await browser.close();
}

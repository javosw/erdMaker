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

const zoomOf = (transform) => {
  const match = /matrix\(([^,]+),/.exec(transform);
  return match ? Number(match[1]) : Number.NaN;
};

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.waitForSelector(".toolbar");
  await page.waitForTimeout(250);
  await addNodeFromCanvas(page, "Entity", 500, 400);
  await addNodeFromCanvas(page, "Entity", 850, 400);

  for (const selector of [".canvas-shell", ".react-flow", ".react-flow__pane"]) {
    const userSelect = await page
      .locator(selector)
      .first()
      .evaluate((element) => getComputedStyle(element).userSelect);
    if (userSelect !== "none") {
      throw new Error(`${selector} still allows native text selection: ${userSelect}`);
    }
  }

  const before = await page
    .locator(".react-flow__viewport")
    .evaluate((element) => getComputedStyle(element).transform);
  await page.evaluate(() => window.__erdPinchZoom?.(1.4, 700, 400));
  await page.waitForTimeout(150);
  const after = await page
    .locator(".react-flow__viewport")
    .evaluate((element) => getComputedStyle(element).transform);
  if (!(zoomOf(after) > zoomOf(before))) {
    throw new Error(`Pinch bridge did not zoom the canvas: ${before} -> ${after}`);
  }

  const wheelPrevented = await page.evaluate(() => {
    const event = new WheelEvent("wheel", {
      ctrlKey: true,
      deltaY: -100,
      bubbles: true,
      cancelable: true,
    });
    document.querySelector(".toolbar")?.dispatchEvent(event);
    return event.defaultPrevented;
  });
  if (!wheelPrevented) throw new Error("Ctrl+wheel over the toolbar was not blocked.");

  const boxes = await page
    .locator(".eer-entity")
    .evaluateAll((elements) =>
      elements.map((element) => {
        const rect = element.getBoundingClientRect();
        return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
      }),
    );
  if (boxes.length < 2) throw new Error("Expected two entities for box selection.");

  const left = Math.min(...boxes.map((box) => box.x)) - 30;
  const top = Math.min(...boxes.map((box) => box.y)) - 30;
  const right = Math.max(...boxes.map((box) => box.x + box.width)) + 30;
  const bottom = Math.max(...boxes.map((box) => box.y + box.height)) + 30;

  await page.keyboard.down("Shift");
  await page.mouse.move(Math.max(5, left), Math.max(60, top));
  await page.mouse.down();
  await page.mouse.move(right, bottom, { steps: 12 });
  await page.mouse.up();
  await page.keyboard.up("Shift");
  await page.waitForTimeout(200);

  const selectedText = await page.locator(".status-selected").textContent();
  if (!selectedText?.includes("2 selected")) {
    throw new Error(`Box selection failed: ${selectedText}`);
  }
  const selectionHalos = await page
    .locator(".react-flow__node.selected .eer-halo-visible.is-idle")
    .evaluateAll((elements) =>
      elements.map((element) => Number(getComputedStyle(element).opacity)),
    );
  if (selectionHalos.length < 2 || selectionHalos.some((opacity) => opacity < 0.99)) {
    throw new Error(
      `Selected nodes are missing their halos: ${JSON.stringify(selectionHalos)}`,
    );
  }
  const duplicateBox = await page
    .locator(".react-flow__nodesselection-rect")
    .evaluate((element) => getComputedStyle(element).display)
    .catch(() => "none");
  if (duplicateBox !== "none") throw new Error("The duplicate selection rectangle is visible.");

  // A plain left drag on empty canvas must pan instead of drawing a box.
  await page.mouse.click(200, 700);
  await page.waitForTimeout(100);
  const viewportBefore = await page
    .locator(".react-flow__viewport")
    .evaluate((element) => getComputedStyle(element).transform);
  await page.mouse.move(200, 700);
  await page.mouse.down();
  await page.mouse.move(320, 760, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(150);
  const viewportAfter = await page
    .locator(".react-flow__viewport")
    .evaluate((element) => getComputedStyle(element).transform);
  if (viewportBefore === viewportAfter) {
    throw new Error("A plain left drag did not pan the diagram.");
  }

  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Pinch/selection smoke passed", {
    zoomBefore: zoomOf(before),
    zoomAfter: zoomOf(after),
    selected: selectedText?.trim(),
  });
} finally {
  await browser.close();
}

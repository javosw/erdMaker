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

  const firstEntity = await page.locator(".eer-entity").nth(0).boundingBox();
  const secondEntity = await page.locator(".eer-entity").nth(1).boundingBox();
  if (!firstEntity || !secondEntity) throw new Error("Missing entities for modifier checks.");
  const firstCenter = {
    x: firstEntity.x + firstEntity.width / 2,
    y: firstEntity.y + firstEntity.height / 2,
  };
  const secondCenter = {
    x: secondEntity.x + secondEntity.width / 2,
    y: secondEntity.y + secondEntity.height / 2,
  };
  await page.mouse.click(firstCenter.x, firstCenter.y);
  await page.keyboard.down("Alt");
  await page.mouse.click(secondCenter.x, secondCenter.y);
  await page.keyboard.up("Alt");
  await page.waitForTimeout(120);
  if ((await page.locator(".react-flow__node.selected").count()) !== 1) {
    throw new Error("Alt+click still creates a multi-selection.");
  }
  await page.mouse.click(firstCenter.x, firstCenter.y);
  await page.keyboard.down("Shift");
  await page.mouse.click(secondCenter.x, secondCenter.y);
  await page.keyboard.up("Shift");
  await page.waitForTimeout(120);
  if ((await page.locator(".react-flow__node.selected").count()) !== 1) {
    throw new Error("Shift+click is still a multi-selection shortcut.");
  }
  await page.mouse.click(firstCenter.x, firstCenter.y);
  await page.keyboard.down("Control");
  await page.keyboard.down("Shift");
  await page.mouse.click(secondCenter.x, secondCenter.y);
  await page.keyboard.up("Shift");
  await page.keyboard.up("Control");
  await page.waitForTimeout(120);
  if ((await page.locator(".react-flow__node.selected").count()) !== 1) {
    throw new Error("Ctrl/Cmd+Shift+click is still a multi-selection shortcut.");
  }
  await page.mouse.click(200, 760);
  await page.waitForTimeout(120);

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

  await page.keyboard.down("Control");
  await page.mouse.move(Math.max(5, left), Math.max(60, top));
  await page.mouse.down();
  await page.mouse.move(right, bottom, { steps: 12 });
  const selectionBoxStyle = await page.evaluate(() => {
    const selection = document.querySelector(".react-flow__selection");
    if (!selection) return null;
    const style = getComputedStyle(selection);
    return {
      borderColor: style.borderTopColor,
      borderStyle: style.borderTopStyle,
      borderWidth: style.borderTopWidth,
      backgroundColor: style.backgroundColor,
    };
  });
  if (
    !selectionBoxStyle ||
    selectionBoxStyle.borderStyle !== "dashed" ||
    selectionBoxStyle.borderWidth !== "2px" ||
    selectionBoxStyle.borderColor !== "rgb(37, 99, 235)" ||
    selectionBoxStyle.backgroundColor === "rgba(0, 0, 0, 0)"
  ) {
    throw new Error(
      `The drag selection box does not use the diagram theme tokens: ${JSON.stringify(selectionBoxStyle)}`,
    );
  }
  await page.mouse.up();
  await page.keyboard.up("Control");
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

  // Attributes and labels must show the same selection halo as EER shapes.
  await page.locator(".eer-entity").first().dblclick();
  await page.waitForSelector(".inspector-popup");
  await page.locator(".inspector-popup .add-node-button", { hasText: "New Attribute" }).click();
  await page.waitForSelector(".eer-attribute");
  await page.locator(".inspector-popup button[title='Close']").click();
  await page.waitForTimeout(350);
  await page.mouse.click(200, 760);
  await page.waitForTimeout(120);

  const attributeHoverBox = await page.locator(".eer-attribute").first().boundingBox();
  if (!attributeHoverBox) throw new Error("No attribute box for hover halo.");
  await page.mouse.move(
    attributeHoverBox.x + attributeHoverBox.width / 2,
    attributeHoverBox.y + attributeHoverBox.height / 2,
  );
  await page.waitForTimeout(180);
  const attributeHoverOpacity = await page
    .locator(".eer-attribute .eer-halo-visible")
    .first()
    .evaluate((element) => getComputedStyle(element).opacity);
  if (attributeHoverOpacity !== "1") {
    throw new Error(`Attribute halo did not appear on hover: ${attributeHoverOpacity}`);
  }
  await page.mouse.move(1200, 800);
  await page.waitForTimeout(120);

  await addNodeFromCanvas(page, "Label", 1050, 650);
  await page.mouse.click(200, 760);
  await page.waitForTimeout(150);

  const selectionCenters = [];
  for (const selector of [".eer-entity", ".eer-attribute", ".eer-label"]) {
    const box = await page.locator(selector).first().boundingBox();
    if (!box) throw new Error(`Missing ${selector} for halo selection.`);
    selectionCenters.push({ selector, x: box.x + box.width / 2, y: box.y + box.height / 2 });
  }
  await page.keyboard.down("Control");
  for (const target of selectionCenters) {
    await page.mouse.click(target.x, target.y);
    await page.waitForTimeout(120);
  }
  await page.keyboard.up("Control");
  await page.mouse.move(1200, 800);
  await page.waitForTimeout(250);

  const mixedSelection = await page.evaluate(() => {
    const selected = [...document.querySelectorAll(".react-flow__node.selected")];
    return {
      count: selected.length,
      halos: selected.map((node) => {
        const halo = node.querySelector(".eer-halo-visible");
        return halo
          ? {
              tag: halo.tagName.toLowerCase(),
              opacity: getComputedStyle(halo).opacity,
            }
          : null;
      }),
    };
  });
  if (
    mixedSelection.count !== 3 ||
    mixedSelection.halos.some((halo) => !halo || halo.opacity !== "1") ||
    !mixedSelection.halos.some((halo) => halo?.tag === "ellipse")
  ) {
    throw new Error(
      `Attributes or labels are missing their selection halos: ${JSON.stringify(mixedSelection)}`,
    );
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

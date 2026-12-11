import { chromium } from "playwright-core";
import { seedWorkspace } from "./smoke-helpers.mjs";

const fixture = {
  version: 1,
  meta: {
    title: "Connection fixture",
    description: "",
    theme: { id: "classic", name: "Classic", revision: 8 },
  },
  nodes: [
    { id: "entity-1", kind: "entity", name: "Author", entityKind: "regular", x: 220, y: 320 },
    { id: "entity-2", kind: "entity", name: "Book", entityKind: "regular", x: 820, y: 320 },
    { id: "relationship-1", kind: "relationship", name: "Writes", weak: false, x: 520, y: 300 },
  ],
  connections: [
    {
      id: "connection-1",
      relationshipId: "relationship-1",
      entityId: "entity-1",
      min: "one",
      max: "many",
      role: "author",
      exactMin: "",
      exactMax: "",
    },
    {
      id: "connection-2",
      relationshipId: "relationship-1",
      entityId: "entity-2",
      min: "zero",
      max: "many",
      role: "book",
      exactMin: "",
      exactMax: "",
    },
  ],
};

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

const viewportScale = async () => {
  const transform = await page
    .locator(".react-flow__viewport")
    .evaluate((element) => getComputedStyle(element).transform);
  const match = transform.match(/matrix\(([^)]+)\)/);
  return match ? Number.parseFloat(match[1].split(",")[0]) : 1;
};

const edgeBox = async (index = 0) => {
  const box = await page.locator(".react-flow__edge-path").nth(index).boundingBox();
  if (!box) throw new Error(`No bounding box for connection ${index}.`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

const statusText = () => page.locator(".status-bar").innerText();

try {
  await seedWorkspace(page, fixture);
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);

  if ((await page.locator(".eer-edge-halo").count()) !== 2) {
    throw new Error("Only deletable relationship lines should expose a halo path.");
  }

  await page.locator(".eer-entity").first().click();
  await page.waitForTimeout(120);
  const nodeHaloWidth = await page
    .locator(".react-flow__node.selected .eer-halo-visible")
    .first()
    .evaluate((element) => getComputedStyle(element).strokeWidth);
  await page.mouse.click(1100, 700);
  await page.waitForTimeout(120);

  const first = await edgeBox(0);
  const firstEdge = page.locator(".react-flow__edge").nth(0);
  const edgeHalo = firstEdge.locator(".eer-edge-halo");
  if ((await edgeHalo.count()) !== 1) {
    throw new Error("The relationship connection has no halo path.");
  }
  await page.mouse.move(first.x, first.y);
  await page.waitForTimeout(180);
  const hoverHalo = await edgeHalo.evaluate((element) => {
    const style = getComputedStyle(element);
    return { opacity: Number(style.opacity), stroke: style.stroke, width: style.strokeWidth };
  });
  if (hoverHalo.opacity !== 1) {
    throw new Error(`Connection halo did not appear on hover: ${JSON.stringify(hoverHalo)}`);
  }
  if (hoverHalo.stroke !== "rgb(37, 99, 235)" || hoverHalo.width !== nodeHaloWidth) {
    throw new Error(
      `Connection halo does not match the node halo width: ${JSON.stringify({
        hoverHalo,
        nodeHaloWidth,
      })}`,
    );
  }
  await page.mouse.move(1200, 800);
  await page.waitForTimeout(160);
  if ((await edgeHalo.evaluate((element) => Number(getComputedStyle(element).opacity))) !== 0) {
    throw new Error("Connection halo stayed visible after hover.");
  }

  await page.mouse.click(first.x, first.y);
  await page.waitForTimeout(150);
  if ((await edgeHalo.evaluate((element) => Number(getComputedStyle(element).opacity))) !== 1) {
    throw new Error("Selected connection has no halo.");
  }

  let status = await statusText();
  if (!status.includes("1 connection selected")) {
    throw new Error(`Connection selection missing from status bar: ${status}`);
  }
  if ((await page.locator(".react-flow__edge.selected").count()) !== 1) {
    throw new Error("Connection edge did not receive the selected class.");
  }
  const selectedStyle = await page
    .locator(".react-flow__edge.selected .react-flow__edge-path")
    .evaluate((element) => {
      const style = getComputedStyle(element);
      return { stroke: style.stroke, width: style.strokeWidth };
    });
  if (selectedStyle.stroke !== "rgb(37, 99, 235)") {
    throw new Error(`Selected edge does not use the diagram theme: ${selectedStyle.stroke}`);
  }

  const scaleBefore = await viewportScale();
  await page.mouse.dblclick(first.x, first.y);
  await page.waitForTimeout(250);
  const scaleAfter = await viewportScale();
  if (Math.abs(scaleAfter - scaleBefore) > 0.001) {
    throw new Error("Double-clicking a connection changed the zoom.");
  }
  const popup = page.locator(".connection-popup");
  await popup.waitFor();
  const details = (await popup.innerText()).toLowerCase();
  for (const expected of [
    "writes",
    "author",
    "min",
    "one",
    "max",
    "many",
    "role",
    "author",
    "exact min",
    "exact max",
    "relationship side",
    "entity side",
    "relationship type",
    "regular",
    "delete connection",
  ]) {
    if (!details.includes(expected)) {
      throw new Error(`Missing connection detail: ${expected}`);
    }
  }

  // Diagram content follows the diagram theme. Relationship labels must use
  // the diagram label tokens instead of app spacing, radius or typography.
  const diagramScope = await page.locator(".app").evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      font: style.getPropertyValue("--erd-font").trim(),
      weight: style.getPropertyValue("--erd-font-weight").trim(),
      radius: style.getPropertyValue("--erd-label-radius").trim(),
      padding: style.getPropertyValue("--erd-label-padding").trim(),
    };
  });
  const edgeLabelStyle = await page.locator(".eer-edge-label").first().evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      fontFamily: style.fontFamily,
      fontWeight: style.fontWeight,
      borderRadius: style.borderRadius,
      paddingLeft: style.paddingLeft,
      paddingRight: style.paddingRight,
    };
  });
  const normalizeFont = (value) =>
    value.replace(/["']/g, "").replace(/\s+/g, "").toLowerCase();
  const expectedRadius = `${Number.parseFloat(diagramScope.radius)}px`;
  const expectedPadding = `${Number.parseFloat(diagramScope.padding)}px`;
  if (normalizeFont(edgeLabelStyle.fontFamily) !== normalizeFont(diagramScope.font)) {
    throw new Error("Relationship labels do not use the diagram font family.");
  }
  if (edgeLabelStyle.fontWeight !== diagramScope.weight) {
    throw new Error("Relationship labels do not use the diagram font weight.");
  }
  if (edgeLabelStyle.borderRadius !== expectedRadius) {
    throw new Error("Relationship labels do not use the diagram label radius.");
  }
  if (
    edgeLabelStyle.paddingLeft !== expectedPadding ||
    edgeLabelStyle.paddingRight !== expectedPadding
  ) {
    throw new Error("Relationship labels do not use the diagram label padding.");
  }

  // Popups are app chrome, so their accent must follow the app theme.
  const appAccent = await page.evaluate(() => {
    const app = document.querySelector(".app");
    const swatch = document.createElement("span");
    swatch.style.color = getComputedStyle(app).getPropertyValue("--ui-accent").trim();
    document.body.append(swatch);
    const color = getComputedStyle(swatch).color;
    swatch.remove();
    return color;
  });
  const popupAccent = await popup.evaluate(
    (element) => getComputedStyle(element).borderTopColor,
  );
  if (popupAccent !== appAccent) {
    throw new Error(
      `Connection popup does not use the app accent: ${popupAccent} !== ${appAccent}`,
    );
  }

  const popupTop = await popup.evaluate((element) => element.getBoundingClientRect().top);
  const statusTop = await page
    .locator(".status-bar")
    .evaluate((element) => element.getBoundingClientRect().top);
  if (popupTop >= statusTop) {
    throw new Error("Connection popup overlaps the status bar.");
  }
  const deleteButtonBox = await popup
    .locator(".connection-popup-delete")
    .boundingBox();
  const popupBox = await popup.boundingBox();
  if (
    !deleteButtonBox ||
    !popupBox ||
    deleteButtonBox.width < popupBox.width - 24
  ) {
    throw new Error(
      `The popup delete button does not span the popup: ${JSON.stringify({
        popupBox,
        deleteButtonBox,
      })}`,
    );
  }

  await popup.locator(".connection-popup-delete").click();
  await page.waitForTimeout(200);
  status = await statusText();
  if (!status.includes("1 connection")) {
    throw new Error(`Deleting the connection did not update the status bar: ${status}`);
  }
  if ((await page.locator(".connection-popup").count()) !== 0) {
    throw new Error("Connection popup stayed open after delete.");
  }

  await page.getByTitle("Undo (Ctrl/Cmd+Z)").click();
  await page.waitForTimeout(200);
  if (!(await statusText()).includes("2 connections")) {
    throw new Error("Undo did not restore the connection.");
  }

  const second = await edgeBox(0);
  await page.mouse.click(second.x, second.y);
  await page.keyboard.press("Delete");
  await page.waitForTimeout(200);
  if (!(await statusText()).includes("1 connection")) {
    throw new Error("Delete key did not remove the selected connection.");
  }
  await page.getByTitle("Undo (Ctrl/Cmd+Z)").click();
  await page.waitForTimeout(200);

  await page.locator(".react-flow__controls-zoomin").click();
  await page.waitForTimeout(200);
  const zoomedScale = await viewportScale();
  if (zoomedScale <= 1) throw new Error(`Zoom-in did not change the scale: ${zoomedScale}`);
  await page.locator(".zoom-reset-button").click();
  await page.waitForTimeout(300);
  const resetScale = await viewportScale();
  if (Math.abs(resetScale - 1) > 0.001) {
    throw new Error(`Zoom reset did not return to 100%: ${resetScale}`);
  }

  await page.keyboard.press("Control+Equal");
  await page.waitForTimeout(220);
  const keyboardZoomIn = await viewportScale();
  if (keyboardZoomIn <= 1) {
    throw new Error(`Keyboard zoom-in did not change the scale: ${keyboardZoomIn}`);
  }
  await page.keyboard.press("Control+Minus");
  await page.waitForTimeout(220);
  const keyboardZoomOut = await viewportScale();
  if (!(keyboardZoomOut < keyboardZoomIn)) {
    throw new Error(`Keyboard zoom-out did not reduce the scale: ${keyboardZoomOut}`);
  }
  await page.keyboard.press("Control+0");
  await page.waitForTimeout(250);
  const keyboardReset = await viewportScale();
  if (Math.abs(keyboardReset - 1) > 0.001) {
    throw new Error(`Keyboard zoom reset did not return to 100%: ${keyboardReset}`);
  }

  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Connection selection smoke passed", {
    selectedStyle,
    scaleBefore,
    scaleAfter,
    zoomedScale,
    resetScale,
    keyboardZoomIn,
    keyboardZoomOut,
    keyboardReset,
  });
} finally {
  await browser.close();
}

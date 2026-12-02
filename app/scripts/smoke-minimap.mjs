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

function parseRgb(value) {
  const match = value.match(/rgba?\(([^)]+)\)/);
  if (!match) throw new Error(`Unsupported colour: ${value}`);
  const parts = match[1].split(",").map((part) => Number.parseFloat(part.trim()));
  return { r: parts[0], g: parts[1], b: parts[2], a: parts[3] ?? 1 };
}

function luminance({ r, g, b }) {
  const channels = [r, g, b].map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(foreground, background) {
  const a = luminance(foreground);
  const b = luminance(background);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

function composite(foreground, background) {
  return {
    r: foreground.r * foreground.a + background.r * (1 - foreground.a),
    g: foreground.g * foreground.a + background.g * (1 - foreground.a),
    b: foreground.b * foreground.a + background.b * (1 - foreground.a),
    a: 1,
  };
}

const minimapState = () =>
  page.evaluate(() => {
    const app = document.querySelector(".app");
    const minimap = document.querySelector(".react-flow__minimap");
    const mask = document.querySelector(".react-flow__minimap-mask");
    if (!app || !minimap || !mask) throw new Error("The minimap is not mounted.");
    const appStyle = getComputedStyle(app);
    const minimapStyle = getComputedStyle(minimap);
    const maskStyle = getComputedStyle(mask);
    return {
      vars: {
        background: appStyle.getPropertyValue("--ui-minimap-background").trim(),
        border: appStyle.getPropertyValue("--ui-minimap-border").trim(),
        borderWidth: appStyle.getPropertyValue("--ui-minimap-border-width").trim(),
        radius: appStyle.getPropertyValue("--ui-minimap-radius").trim(),
        node: appStyle.getPropertyValue("--ui-minimap-node").trim(),
        nodeRadius: appStyle.getPropertyValue("--ui-minimap-node-radius").trim(),
        mask: appStyle.getPropertyValue("--ui-minimap-mask").trim(),
        viewport: appStyle.getPropertyValue("--ui-minimap-viewport").trim(),
        viewportWidth: appStyle.getPropertyValue("--ui-minimap-viewport-width").trim(),
      },
      minimapNodes: [...document.querySelectorAll(".react-flow__minimap-node")].map(
        (node) => getComputedStyle(node).fill,
      ),
      minimap: {
        backgroundColor: minimapStyle.backgroundColor,
        borderColor: minimapStyle.borderTopColor,
        borderWidth: minimapStyle.borderTopWidth,
        borderRadius: minimapStyle.borderTopLeftRadius,
      },
      mask: {
        fill: maskStyle.fill,
        stroke: maskStyle.stroke,
        strokeWidth: maskStyle.strokeWidth,
      },
    };
  });

const clickAppTheme = async (name) => {
  await page.locator("button[title^='Theme']").click();
  await page.waitForSelector(".theme-dialog");
  await page.getByRole("tab", { name: "App", exact: true }).click();
  const cards = page.locator(".theme-card");
  const count = await cards.count();
  for (let index = 0; index < count; index += 1) {
    const card = cards.nth(index);
    if ((await card.locator("strong").textContent()) === name) {
      await card.click();
      await page.waitForTimeout(150);
      return;
    }
  }
  throw new Error(`Theme card not found: ${name}`);
};

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForSelector(".toolbar");
  await addNodeFromCanvas(page, "Entity", 600, 400);
  await addNodeFromCanvas(page, "Relationship", 820, 400);
  await addNodeFromCanvas(page, "Label", 600, 540);
  await page.mouse.move(1000, 700);
  await page.waitForTimeout(150);

  const defaults = await minimapState();
  if (defaults.vars.background !== "#ffffff") {
    throw new Error(`Unexpected minimap background token: ${defaults.vars.background}`);
  }
  if (defaults.minimap.backgroundColor !== "rgb(255, 255, 255)") {
    throw new Error(`The minimap does not inherit the app panel: ${defaults.minimap.backgroundColor}`);
  }
  if (defaults.minimap.borderColor !== "rgb(100, 116, 139)") {
    throw new Error(`The minimap border does not inherit uiBorder: ${defaults.minimap.borderColor}`);
  }
  if (defaults.vars.node !== "#1d4ed8") {
    throw new Error(`Unexpected minimap node token: ${defaults.vars.node}`);
  }
  if (
    defaults.minimapNodes.length < 3 ||
    new Set(defaults.minimapNodes).size !== 1 ||
    defaults.minimapNodes[0] !== "rgb(29, 78, 216)"
  ) {
    throw new Error(`Minimap nodes do not use one app-theme colour: ${JSON.stringify(defaults.minimapNodes)}`);
  }
  if (
    defaults.vars.borderWidth !== "1.5px" ||
    Number.parseFloat(defaults.minimap.borderWidth) <= 0 ||
    defaults.minimap.borderRadius !== "0px"
  ) {
    throw new Error(`The minimap frame tokens did not apply: ${JSON.stringify(defaults)}`);
  }
  if (defaults.mask.stroke !== "rgb(29, 78, 216)") {
    throw new Error(`The viewport rectangle is not using the theme colour: ${defaults.mask.stroke}`);
  }
  if (defaults.mask.fill !== "rgba(15, 23, 42, 0.16)") {
    throw new Error(`The minimap mask is not using the theme colour: ${defaults.mask.fill}`);
  }
  // React Flow scales the mask stroke into minimap user units, so the computed
  // value is larger than the requested CSS pixels. Only require a visible line.
  if (!(Number.parseFloat(defaults.mask.strokeWidth) > 0.5)) {
    throw new Error(`Unexpected viewport stroke width: ${defaults.mask.strokeWidth}`);
  }

  const background = parseRgb(defaults.minimap.backgroundColor);
  const viewport = parseRgb(defaults.mask.stroke);
  const mask = parseRgb(defaults.mask.fill);
  const node = parseRgb(defaults.minimapNodes[0]);
  const nodeContrast = contrast(node, background);
  if (nodeContrast < 3) {
    throw new Error(`The minimap node contrast is too low: ${nodeContrast.toFixed(2)}`);
  }
  const viewportContrast = contrast(viewport, background);
  if (viewportContrast < 3) {
    throw new Error(`The viewport border contrast is too low: ${viewportContrast.toFixed(2)}`);
  }
  const maskedContrast = contrast(viewport, composite(mask, background));
  if (maskedContrast < 3) {
    throw new Error(`The viewport border disappears over the mask: ${maskedContrast.toFixed(2)}`);
  }

  await clickAppTheme("Aero Compact Dark");
  const dark = await minimapState();
  if (dark.vars.background !== "#122a32" || dark.vars.viewport !== "#67e8f9") {
    throw new Error(`The dark minimap tokens did not apply: ${JSON.stringify(dark.vars)}`);
  }
  if (dark.minimap.backgroundColor !== "rgb(18, 42, 50)") {
    throw new Error(`The dark minimap background did not apply: ${dark.minimap.backgroundColor}`);
  }
  if (dark.mask.stroke !== "rgb(103, 232, 249)") {
    throw new Error(`The dark viewport stroke did not apply: ${dark.mask.stroke}`);
  }
  if (dark.minimap.borderColor !== "rgb(43, 107, 122)") {
    throw new Error(`The dark minimap border did not apply: ${dark.minimap.borderColor}`);
  }
  if (
    dark.minimapNodes.length < 3 ||
    new Set(dark.minimapNodes).size !== 1 ||
    dark.minimapNodes[0] !== "rgb(34, 211, 238)"
  ) {
    throw new Error(`The dark minimap nodes did not use the app accent: ${JSON.stringify(dark.minimapNodes)}`);
  }

  const darkBackground = parseRgb(dark.minimap.backgroundColor);
  const darkViewport = parseRgb(dark.mask.stroke);
  const darkMask = parseRgb(dark.mask.fill);
  const darkNode = parseRgb(dark.minimapNodes[0]);
  if (contrast(darkNode, darkBackground) < 3) {
    throw new Error("The dark minimap node does not contrast with the surface.");
  }
  if (contrast(darkViewport, darkBackground) < 3) {
    throw new Error("The dark viewport border does not contrast with the minimap.");
  }
  if (contrast(darkViewport, composite(darkMask, darkBackground)) < 3) {
    throw new Error("The dark viewport border disappears over the mask.");
  }

  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Minimap theme smoke passed", {
    light: {
      background: defaults.minimap.backgroundColor,
      border: defaults.minimap.borderColor,
      node: defaults.minimapNodes[0],
      viewport: defaults.mask.stroke,
      contrast: Number(viewportContrast.toFixed(2)),
      nodeContrast: Number(nodeContrast.toFixed(2)),
    },
    dark: {
      background: dark.minimap.backgroundColor,
      border: dark.minimap.borderColor,
      node: dark.minimapNodes[0],
      viewport: dark.mask.stroke,
    },
  });
} finally {
  await browser.close();
}

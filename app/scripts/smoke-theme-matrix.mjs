import { chromium } from "playwright-core";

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

const APP_THEMES = [
  ["Aero Compact", "#f4fdff"],
  ["Aero Compact Dark", "#0c2028"],
  ["Monochrome", "#ffffff"],
  ["Monochrome Dark", "#000000"],
  ["Grayscale", "#ffffff"],
  ["Grayscale Dark", "#242424"],
  ["Joy", "#ffffff"],
  ["Joy Dark", "#121a2e"],
  ["Office", "#ffffff"],
  ["Office Dark", "#1e293b"],
];

const DIAGRAM_THEMES = [
  ["Monochrome", "#ffffff"],
  ["Monochrome Dark", "#000000"],
  ["Classic", "#ffffff"],
  ["Classic Dark", "#111318"],
  ["Grayscale", "#f0f0f0"],
  ["Grayscale Dark", "#161616"],
  ["Office", "#ffffff"],
  ["Office Dark", "#0f172a"],
];

function rgb(hex) {
  const value = hex.replace("#", "");
  return `rgb(${Number.parseInt(value.slice(0, 2), 16)}, ${Number.parseInt(
    value.slice(2, 4),
    16,
  )}, ${Number.parseInt(value.slice(4, 6), 16)})`;
}

const cssVar = (name) =>
  page.locator(".app").evaluate(
    (element, variable) => getComputedStyle(element).getPropertyValue(variable).trim(),
    name,
  );

const flowBackground = () =>
  page.locator(".react-flow").evaluate((element) => getComputedStyle(element).backgroundColor);

async function clickTheme(name) {
  const cards = page.locator(".theme-card");
  const count = await cards.count();
  for (let index = 0; index < count; index += 1) {
    const card = cards.nth(index);
    if ((await card.locator("strong").textContent()) === name) {
      await card.click();
      await page.waitForTimeout(100);
      return;
    }
  }
  throw new Error(`Theme card not found: ${name}`);
}

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.waitForSelector(".toolbar");
  await page.locator("button[title^='Theme']").click();
  await page.waitForSelector(".theme-dialog");

  await page.getByRole("tab", { name: "App", exact: true }).click();
  for (const [name, expected] of APP_THEMES) {
    await clickTheme(name);
    if ((await cssVar("--ui-background-top")) !== expected) {
      throw new Error(`App theme ${name} did not apply.`);
    }
    if ((await cssVar("--erd-canvas")) !== "#ffffff") {
      throw new Error(`App theme ${name} changed the diagram theme.`);
    }
  }

  // Keep the most recent app theme to verify the scopes stay independent.
  await clickTheme("Office Dark");
  const appBackground = await cssVar("--ui-background-top");

  await page.getByRole("tab", { name: "Diagram", exact: true }).click();
  for (const [name, expected] of DIAGRAM_THEMES) {
    await clickTheme(name);
    if ((await cssVar("--erd-canvas")) !== expected) {
      throw new Error(`Diagram theme ${name} did not apply.`);
    }
    if ((await flowBackground()) !== rgb(expected)) {
      throw new Error(`Diagram theme ${name} did not repaint the canvas.`);
    }
    if ((await cssVar("--ui-background-top")) !== appBackground) {
      throw new Error(`Diagram theme ${name} changed the app theme.`);
    }
    if ((await cssVar("--erd-node-border-width")) !== "2px") {
      throw new Error(`Diagram theme ${name} does not use a 2 px node border.`);
    }
    if ((await cssVar("--erd-label-scrollbar-width")) !== "8px") {
      throw new Error(`Diagram theme ${name} is missing its scrollbar width.`);
    }
    if (!(await cssVar("--erd-label-scrollbar-thumb"))) {
      throw new Error(`Diagram theme ${name} is missing its scrollbar thumb.`);
    }
  }

  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Theme matrix passed", {
    appThemes: APP_THEMES.map(([name]) => name),
    diagramThemes: DIAGRAM_THEMES.map(([name]) => name),
  });
} finally {
  await browser.close();
}

import { chromium } from "playwright-core";

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox", "--disable-gpu"],
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  // This is the regression condition: React Flow's background SVG used to
  // resolve light-dark(transparent, #141414) to #141414 on dark systems and
  // cover the diagram theme canvas.
  colorScheme: "dark",
});
const page = await context.newPage();
const baseUrl = process.env.BASE_URL || "http://127.0.0.1:4173/";
const errors = [];

page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});

function rgb(hex) {
  const value = hex.replace("#", "");
  return `rgb(${Number.parseInt(value.slice(0, 2), 16)}, ${Number.parseInt(
    value.slice(2, 4),
    16,
  )}, ${Number.parseInt(value.slice(4, 6), 16)})`;
}

const backgrounds = () =>
  page.evaluate(() => {
    const flow = document.querySelector(".react-flow");
    const background = document.querySelector(".react-flow__background");
    return {
      canvas: getComputedStyle(flow).getPropertyValue("--erd-canvas").trim(),
      flow: getComputedStyle(flow).backgroundColor,
      svg: background ? getComputedStyle(background).backgroundColor : null,
      prefersDark: window.matchMedia("(prefers-color-scheme: dark)").matches,
    };
  });

const cssVar = (name) =>
  page.locator(".app").evaluate(
    (element, variable) => getComputedStyle(element).getPropertyValue(variable).trim(),
    name,
  );

async function clickTheme(name) {
  const cards = page.locator(".theme-card");
  const count = await cards.count();
  for (let index = 0; index < count; index += 1) {
    const card = cards.nth(index);
    if ((await card.locator("strong").textContent()) === name) {
      await card.click();
      await page.waitForTimeout(120);
      return;
    }
  }
  throw new Error(`Theme card not found: ${name}`);
}

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.waitForSelector(".toolbar");
  await page.locator(".add-group button", { hasText: "Entity" }).click();
  await page.waitForSelector(".eer-entity");

  const initial = await backgrounds();
  if (!initial.prefersDark) throw new Error("The dark colour-scheme emulation is not active.");
  if (initial.canvas !== "#ffffff") throw new Error(`Unexpected Classic canvas: ${initial.canvas}`);
  if (initial.svg !== rgb("#ffffff")) {
    throw new Error(`The React Flow background SVG is not painting Classic: ${initial.svg}`);
  }
  if (initial.flow !== rgb("#ffffff")) {
    throw new Error(`The React Flow canvas is not painting Classic: ${initial.flow}`);
  }

  await page.locator("button[title^='Theme']").click();
  await page.waitForSelector(".theme-dialog");
  await page.getByRole("tab", { name: "Diagram", exact: true }).click();

  await clickTheme("High Contrast Reserved Dark");
  const darkDiagram = await backgrounds();
  if (darkDiagram.canvas !== "#0f172a" || darkDiagram.svg !== rgb("#0f172a")) {
    throw new Error(`The dark diagram theme was covered: ${JSON.stringify(darkDiagram)}`);
  }

  await page.getByRole("tab", { name: "App", exact: true }).click();
  await clickTheme("Aero Compact Dark");
  const darkApp = await backgrounds();
  if (darkApp.svg !== rgb("#0f172a")) {
    throw new Error(`Changing the app theme altered the diagram canvas: ${darkApp.svg}`);
  }
  if ((await cssVar("--ui-background-top")) !== "#0c2028") {
    throw new Error("The dark app theme did not apply.");
  }

  await page.getByRole("tab", { name: "Diagram", exact: true }).click();
  await clickTheme("Classic Compact");
  const restored = await backgrounds();
  if (restored.svg !== rgb("#ffffff") || restored.flow !== rgb("#ffffff")) {
    throw new Error(`Classic did not restore a white canvas: ${JSON.stringify(restored)}`);
  }

  await clickTheme("High Contrast Colorful");
  const colorful = await backgrounds();
  if (colorful.svg !== rgb("#fffdf7")) {
    throw new Error(`The colorful light canvas did not apply: ${colorful.svg}`);
  }

  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Dark-scheme canvas passed", {
    initial: initial.svg,
    darkDiagram: darkDiagram.svg,
    darkApp: darkApp.svg,
    restored: restored.svg,
    colorful: colorful.svg,
  });
} finally {
  await browser.close();
}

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

const cssVar = (name) =>
  page.locator(".app").evaluate(
    (element, variable) => getComputedStyle(element).getPropertyValue(variable).trim(),
    name,
  );

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.waitForSelector(".toolbar");

  if ((await page.getByRole("button", { name: "Theme", exact: true }).count()) !== 1) {
    throw new Error("Expected exactly one Theme button.");
  }
  if ((await page.getByRole("button", { name: "App theme" }).count()) !== 0) {
    throw new Error("The old App theme button is still present.");
  }

  await page.getByRole("button", { name: "Theme", exact: true }).click();
  await page.waitForSelector(".theme-dialog");

  for (const name of ["App", "Diagram", "Custom"]) {
    if ((await page.getByRole("tab", { name, exact: true }).count()) !== 1) {
      throw new Error(`Missing ${name} tab.`);
    }
  }
  if (
    (await page.getByRole("tab", { name: "Diagram", exact: true }).getAttribute("aria-selected")) !==
    "true"
  ) {
    throw new Error("The theme modal should open on the Diagram tab.");
  }

  await page.getByRole("tab", { name: "App", exact: true }).click();
  await page.getByRole("button", { name: /Aero Compact Dark/ }).first().click();
  if ((await cssVar("--ui-background-top")) !== "#0c2028") {
    throw new Error("The app theme did not change.");
  }
  if ((await cssVar("--erd-canvas")) !== "#f7fdff") {
    throw new Error("Changing the app theme changed the diagram theme.");
  }

  await page.getByRole("tab", { name: "Diagram", exact: true }).click();
  if ((await page.locator(".theme-preview").count()) !== 1) {
    throw new Error("The diagram theme preview is missing.");
  }
  const search = page.locator(".theme-search input");
  await search.fill("Mono");
  if ((await page.locator(".theme-card").count()) !== 1) {
    throw new Error("Theme search did not filter the diagram library.");
  }
  await search.fill("");
  await page.getByRole("button", { name: /Aero Compact Dark/ }).first().click();
  if ((await cssVar("--erd-canvas")) !== "#0e1c22") {
    throw new Error("The diagram theme did not change.");
  }
  if ((await cssVar("--ui-background-top")) !== "#0c2028") {
    throw new Error("Changing the diagram theme changed the app theme.");
  }

  await page.getByRole("tab", { name: "Custom", exact: true }).click();
  await page.waitForSelector(".theme-workbench");
  for (const name of ["Import", "Export current", "Save current"]) {
    if ((await page.getByRole("button", { name: new RegExp(name) }).count()) === 0) {
      throw new Error(`Missing ${name} in the Custom tab.`);
    }
  }
  const currentTheme = await page.locator(".theme-detail-title").textContent();
  if (currentTheme !== "Aero Compact Dark") {
    throw new Error(`Unexpected current theme: ${currentTheme}`);
  }

  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Theme tabs smoke passed", {
    tabs: 3,
    appTheme: "Aero Compact Dark",
    diagramTheme: currentTheme,
  });
} finally {
  await browser.close();
}

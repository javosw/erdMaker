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
  if ((await page.locator(".theme-pick-card").count()) !== 16) {
    throw new Error("The app theme gallery does not show all sixteen themes.");
  }
  if ((await page.locator(".theme-pick-card .theme-card-description").count()) !== 0) {
    throw new Error("App theme cards still render descriptions.");
  }
  if ((await page.locator(".theme-pick-card .theme-preview-app").count()) !== 16) {
    throw new Error("The app theme cards are missing their app previews.");
  }
  const appPreviewBox = await page
    .locator(".theme-pick-card .theme-preview-app")
    .first()
    .boundingBox();
  if (!appPreviewBox || appPreviewBox.width < 220 || appPreviewBox.height < 100) {
    throw new Error(`The app preview is too small: ${JSON.stringify(appPreviewBox)}`);
  }
  await page.getByRole("button", { name: /Aero Compact Dark/ }).first().click();
  if ((await cssVar("--ui-background-top")) !== "#0c2028") {
    throw new Error("The app theme did not change.");
  }
  if ((await cssVar("--erd-canvas")) !== "#ffffff") {
    throw new Error("Changing the app theme changed the diagram theme.");
  }

  await page.getByRole("tab", { name: "Diagram", exact: true }).click();
  if ((await page.locator(".theme-pick-card").count()) !== 14) {
    throw new Error("The diagram theme gallery does not show all fourteen themes.");
  }
  if ((await page.locator(".theme-pick-card .theme-card-description").count()) !== 0) {
    throw new Error("Diagram theme cards still render descriptions.");
  }
  if ((await page.locator(".theme-pick-card .theme-preview svg").count()) !== 14) {
    throw new Error("The diagram theme cards are missing their full previews.");
  }
  const search = page.locator(".theme-search input");
  await search.fill("Classic");
  if ((await page.locator(".theme-card").count()) !== 2) {
    throw new Error("Theme search did not filter the diagram library.");
  }
  await search.fill("");
  await page.getByRole("button", { name: /Classic\b/ }).first().click();
  if ((await cssVar("--erd-canvas")) !== "#ffffff") {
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
  if (currentTheme !== "Classic") {
    throw new Error(`Unexpected current theme: ${currentTheme}`);
  }

  await page.getByRole("button", { name: /Lines, labels & halo/ }).click();
  if (
    (await page.locator(".color-field", { hasText: "Label resize corner" }).count()) !== 1
  ) {
    throw new Error("The label resize corner color token is not editable.");
  }
  await page.getByRole("button", { name: /Geometry & typography/ }).click();
  if (
    (await page.locator(".theme-metrics label", { hasText: "Label resize size" }).count()) !==
    1
  ) {
    throw new Error("The label resize size token is not editable.");
  }

  await page.getByRole("button", { name: /Surface texture/ }).click();
  if ((await page.locator(".texture-field").count()) !== 2) {
    throw new Error("The canvas and node texture tokens are not editable.");
  }
  await page.locator(".texture-field select").first().selectOption("grain");
  await page.waitForTimeout(120);
  const canvasTexture = await page
    .locator(".app")
    .evaluate((element) =>
      getComputedStyle(element).getPropertyValue("--erd-canvas-texture").trim(),
    );
  if (!canvasTexture.includes("data:image/svg")) {
    throw new Error("The canvas texture token did not reach the canvas layer.");
  }

  // Editing the canvas token must repaint the real React Flow surface, not
  // only the CSS variable or the small preview inside the dialog.
  const canvasInput = page.locator(".theme-color-grid input[type=color]").first();
  await canvasInput.fill("#123456");
  await page.waitForTimeout(150);
  const flowBackground = await page
    .locator(".react-flow")
    .evaluate((element) => getComputedStyle(element).backgroundColor);
  if (flowBackground !== "rgb(18, 52, 86)") {
    throw new Error(`The diagram canvas did not repaint: ${flowBackground}`);
  }

  // Switching from a dark/custom canvas back to the bundled theme must repaint
  // the real canvas, not leave the old background behind.
  await page.getByRole("tab", { name: "Diagram", exact: true }).click();
  await page.getByRole("button", { name: /Classic\b/ }).first().click();
  await page.waitForTimeout(150);
  const restoredBackground = await page
    .locator(".react-flow")
    .evaluate((element) => getComputedStyle(element).backgroundColor);
  if (restoredBackground !== "rgb(255, 255, 255)") {
    throw new Error(`The diagram canvas did not return to the default: ${restoredBackground}`);
  }

  await search.fill("Office");
  if ((await page.locator(".theme-card").count()) !== 2) {
    throw new Error("The Office diagram themes are not all listed.");
  }
  await search.fill("");

  await page.getByRole("tab", { name: "App", exact: true }).click();
  await page.getByRole("button", { name: /Joy Dark/ }).first().click();
  if ((await cssVar("--ui-background-top")) !== "#121a2e") {
    throw new Error("The Joy Dark app theme did not apply.");
  }
  if ((await cssVar("--erd-canvas")) !== "#ffffff") {
    throw new Error("Changing the Joy Dark app theme changed the diagram theme.");
  }

  await page.getByRole("tab", { name: "Diagram", exact: true }).click();
  await page.getByRole("button", { name: /Office Dark/ }).first().click();
  if ((await cssVar("--erd-canvas")) !== "#101010") {
    throw new Error("The Office Dark diagram theme did not apply.");
  }
  if ((await cssVar("--ui-background-top")) !== "#121a2e") {
    throw new Error("Changing the Office Dark diagram theme changed the app theme.");
  }
  const officeDarkBackground = await page
    .locator(".react-flow")
    .evaluate((element) => getComputedStyle(element).backgroundColor);
  if (officeDarkBackground !== "rgb(16, 16, 16)") {
    throw new Error(`The Office Dark canvas did not repaint: ${officeDarkBackground}`);
  }

  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Theme tabs smoke passed", {
    tabs: 3,
    appTheme: "Joy Dark",
    diagramTheme: "Office Dark",
  });
} finally {
  await browser.close();
}

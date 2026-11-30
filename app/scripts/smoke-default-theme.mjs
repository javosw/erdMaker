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

const appTheme = () => page.evaluate(() => document.documentElement.dataset.theme);
const appBackground = () =>
  page.evaluate(() =>
    getComputedStyle(document.documentElement)
      .getPropertyValue("--ui-background-top")
      .trim(),
  );

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.waitForSelector(".toolbar");

  if ((await appTheme()) !== "high-contrast-reserved") {
    throw new Error(`Unexpected fresh default app theme: ${await appTheme()}`);
  }
  if ((await appBackground()) !== "#ffffff") {
    throw new Error(`Unexpected fresh default background: ${await appBackground()}`);
  }

  // Existing users with version 0 should be migrated once to the new default.
  await page.evaluate(() => {
    localStorage.setItem(
      "erdmaker.themes.v1",
      JSON.stringify({
        state: { appThemeId: "aero-compact", userDiagramThemes: [] },
        version: 0,
      }),
    );
  });
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForSelector(".toolbar");

  if ((await appTheme()) !== "high-contrast-reserved") {
    throw new Error(`The old app theme was not migrated: ${await appTheme()}`);
  }

  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Default app theme passed", {
    theme: await appTheme(),
    background: await appBackground(),
  });
} finally {
  await browser.close();
}

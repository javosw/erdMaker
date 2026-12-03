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

const helpMenu = () => page.getByRole("button", { name: "Help", exact: true });

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForSelector(".toolbar");

  await addNodeFromCanvas(page, "Entity", 600, 400);
  await page.locator(".eer-entity").first().dblclick();
  await page.waitForSelector(".inspector-popup");
  if ((await page.locator(".canvas-context-menu").count()) !== 0) {
    throw new Error("Double-clicking a node opened the canvas add menu.");
  }
  await page.locator(".inspector-popup button[title='Close']").click();
  await page.locator(".eer-entity").first().click();
  await page.waitForTimeout(150);

  // A selected element must not be deleted while a modal dialog is open.
  await helpMenu().click();
  await page.getByRole("menuitem", { name: "About ERD Maker" }).click();
  await page.waitForSelector(".help-dialog");
  await page.keyboard.press("Delete");
  await page.waitForTimeout(150);
  if ((await page.locator(".eer-entity").count()) !== 1) {
    throw new Error("Delete removed the selection behind the Help dialog.");
  }
  const aboutLink = page.locator(
    '.help-about-repo[href="https://github.com/javosw/erdMaker"]',
  );
  if ((await aboutLink.count()) !== 1 || (await aboutLink.locator("svg").count()) !== 1) {
    throw new Error("The About tab is missing its repository link with a GitHub icon.");
  }
  if (!(await aboutLink.innerText()).includes("github.com/javosw/erdMaker")) {
    throw new Error("The About repository link does not show the URL.");
  }
  if (!(await page.locator(".help-about-source").innerText()).includes("source code")) {
    throw new Error("The About repository link is missing its source-code context.");
  }
  if ((await page.locator(".help-about-mark").getAttribute("src")) !== "/icon.svg") {
    throw new Error("The About identity is missing its app mark.");
  }
  if ((await page.locator(".help-about-fact").count()) !== 3) {
    throw new Error("The About tab is missing its product facts.");
  }
  if ((await page.locator(".help-tech-note").count()) !== 0) {
    throw new Error("The About technology tagline is still present.");
  }
  const aboutText = await page.locator(".help-about").innerText();
  if (!aboutText.includes("ERD notation") || aboutText.includes("EER notation")) {
    throw new Error("The About notation copy is not using ERD consistently.");
  }
  await page.keyboard.press("Escape");
  await page.waitForSelector(".help-dialog", { state: "detached" });

  // Right-click no longer opens the add menu; double-click on empty canvas does.
  await page.mouse.click(300, 700, { button: "right" });
  await page.waitForTimeout(150);
  if ((await page.locator(".canvas-context-menu").count()) !== 0) {
    throw new Error("Right-click still opens the add menu.");
  }
  await page.mouse.dblclick(300, 700);
  await page.waitForSelector(".canvas-context-menu");
  await page.keyboard.press("Escape");

  await helpMenu().click();
  await page.getByRole("menuitem", { name: "User guide" }).click();
  await page.waitForSelector(".help-dialog");
  const instructions = await page.locator(".help-body").innerText();
  if (
    !instructions.includes("Double-click empty canvas") ||
    !instructions.includes("attribute cluster")
  ) {
    throw new Error(`Instructions content is incomplete: ${instructions}`);
  }

  await page.getByRole("tab", { name: "Shortcuts" }).click();
  await page.waitForTimeout(100);
  const shortcuts = await page.locator(".help-body").innerText();
  for (const expected of [
    "New document",
    "Undo",
    "Zoom in",
    "Reset zoom to 100%",
    "Ctrl/Cmd",
    "Double-click",
  ]) {
    if (!shortcuts.includes(expected)) {
      throw new Error(`Shortcut content is missing: ${expected}`);
    }
  }

  const multiSelectRows = page.locator(".shortcut-row", {
    hasText: "Add or remove a node from the selection",
  });
  if ((await multiSelectRows.count()) !== 1) {
    throw new Error("The multi-selection shortcut is duplicated in the help matrix.");
  }
  const multiSelectText = await multiSelectRows.innerText();
  if (!multiSelectText.includes("Ctrl/Cmd") || multiSelectText.includes("Shift")) {
    throw new Error(`Unexpected multi-selection shortcut: ${multiSelectText}`);
  }

  await page.getByRole("tab", { name: "About" }).click();
  await page.waitForTimeout(100);
  const about = await page.locator(".help-body").innerText();
  if (!about.includes("ERD Maker")) {
    throw new Error("The About tab is missing the app name.");
  }
  for (const technology of ["React 18", "React Flow", "Zustand", "Tauri 2"]) {
    if (!about.includes(technology)) {
      throw new Error(`The About tab is missing its technology list: ${technology}`);
    }
  }

  await page.keyboard.press("Escape");
  await page.waitForSelector(".help-dialog", { state: "detached" });

  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Help smoke passed", {
    instructions: true,
    shortcuts: true,
    about: true,
    deleteGuard: true,
    rightClickRemoved: true,
  });
} finally {
  await browser.close();
}

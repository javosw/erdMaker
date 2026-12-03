import { chromium } from "playwright-core";
import { addNodeFromCanvas } from "./smoke-helpers.mjs";

const executablePath = process.env.CHROMIUM_PATH || "/usr/bin/chromium";
const baseUrl = process.env.BASE_URL || "http://127.0.0.1:4173/";

const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ["--no-sandbox", "--disable-gpu"],
});

const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(`console: ${message.text()}`);
});

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.waitForSelector(".toolbar", { timeout: 10000 });

  const initialTitle = await page.title();
  if (!initialTitle.includes("ERD Maker")) throw new Error(`Unexpected title: ${initialTitle}`);

  const welcome = await page.locator(".empty-card h2").textContent();
  if (welcome !== "Welcome to ERD Maker") {
    throw new Error(`Unexpected welcome message: ${welcome}`);
  }
  if ((await page.locator(".empty-kicker").count()) !== 0) {
    throw new Error("The old Offline EER editor kicker is still present.");
  }
  const intro = (await page.locator(".empty-intro").innerText()).toLowerCase();
  if (!intro.includes("double-click") || intro.includes("local-first")) {
    throw new Error(`The welcome copy is out of date: ${intro}`);
  }
  if ((await page.locator(".empty-step").count()) !== 3) {
    throw new Error("The welcome card is missing its three quick-start steps.");
  }
  if ((await page.locator(".empty-motif, .empty-motif-wrap").count()) !== 0) {
    throw new Error("The welcome card still contains the large illustration.");
  }
  if ((await page.locator(".empty-card a, .empty-repo-link").count()) !== 0) {
    throw new Error("The welcome card still contains a repository link.");
  }

  const brand = page.locator(".brand");
  if ((await brand.count()) !== 1) {
    throw new Error("The top bar is missing its wordmark.");
  }
  if ((await brand.innerText()).trim() !== "ERD Maker") {
    throw new Error(`Unexpected top-bar brand: ${await brand.innerText()}`);
  }
  if ((await brand.evaluate((element) => element.tagName)) !== "DIV") {
    throw new Error("The top-bar brand is still a link.");
  }
  await page.locator(".brand-name").click({ clickCount: 3 });
  const selectedBrand = await page.evaluate(() => window.getSelection()?.toString() ?? "");
  if (selectedBrand.trim() !== "ERD Maker") {
    throw new Error("The top-bar wordmark cannot be selected as text.");
  }
  await page.evaluate(() => window.getSelection()?.removeAllRanges());
  if ((await page.locator(".brand-mark, .toolbar a[href*='github']").count()) !== 0) {
    throw new Error("The top bar still contains the app icon or a repository link.");
  }
  if (await page.evaluate(() => "ERDMAKER_REPO_URL" in window)) {
    throw new Error("The repository URL global is still exposed.");
  }

  await addNodeFromCanvas(page, "Entity", 600, 400);
  await addNodeFromCanvas(page, "Relationship", 850, 400);

  await page.locator(".eer-relationship").dblclick();
  await page.waitForSelector(".inspector-popup");
  const inspectorTitle = await page.locator(".inspector-head .inspector-kicker").textContent();
  if (inspectorTitle !== "Relationship") throw new Error(`Expected relationship inspector, got ${inspectorTitle}`);

  await page.locator(".add-connection-row select").selectOption({ index: 1 });
  await page.locator(".add-connection-row button", { hasText: "Add Connection" }).click();
  await page.waitForSelector(".connection-card");

  await page.locator(".inspector-popup .add-node-button", { hasText: "New Attribute" }).click();
  await page.waitForSelector(".eer-attribute");

  const entity = page.locator(".eer-entity").first();
  const relationship = page.locator(".eer-relationship").first();
  await entity.click();
  await relationship.click({ modifiers: ["Control"] });
  const selectedText = await page.locator(".status-selected").textContent();
  if (!selectedText?.includes("2 selected")) throw new Error(`Multi-select failed: ${selectedText}`);

  const nodeId = await entity.evaluate((element) => element.closest(".react-flow__node")?.getAttribute("data-id"));
  if (!nodeId) throw new Error("Could not read node id");
  const beforeTransform = await page
    .locator(`.react-flow__node[data-id="${nodeId}"]`)
    .evaluate((element) => element.style.transform);

  const box = await entity.boundingBox();
  if (!box) throw new Error("No entity bounding box");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2 + 40, { steps: 8 });
  await page.mouse.up();

  const afterTransform = await page
    .locator(`.react-flow__node[data-id="${nodeId}"]`)
    .evaluate((element) => element.style.transform);
  if (afterTransform === beforeTransform) throw new Error("Drag did not move the node");

  await page.getByTitle("Undo (Ctrl/Cmd+Z)").click();
  const undoneTransform = await page
    .locator(`.react-flow__node[data-id="${nodeId}"]`)
    .evaluate((element) => element.style.transform);
  if (undoneTransform !== beforeTransform) {
    throw new Error(`Undo did not restore position: ${beforeTransform} -> ${undoneTransform}`);
  }

  if ((await page.getByRole("button", { name: "Source" }).count()) !== 0) {
    throw new Error("The Source button must not be in the top bar.");
  }
  await page.getByRole("button", { name: "File", exact: true }).click();
  for (const label of [
    /New diagram/,
    /Open diagram/,
    /Save diagram/,
    /Download YAML copy/,
    /Export whole diagram as PNG/,
    /Export selection as PNG/,
    /Edit YAML source/,
  ]) {
    if ((await page.getByRole("menuitem", { name: label }).count()) !== 1) {
      throw new Error(`The File menu is missing ${label}.`);
    }
  }
  if ((await page.getByRole("menuitem", { name: /Load example|Save as/ }).count()) !== 0) {
    throw new Error("The File menu still contains a removed item.");
  }
  await page.getByRole("menuitem", { name: /Edit YAML source/ }).click();
  await page.waitForSelector(".source-dialog .cm-content");
  const sourceText = await page.locator(".source-dialog .cm-content").innerText();
  if (!sourceText.includes("version: 1")) throw new Error("Source dialog did not show YAML");
  await page.getByRole("button", { name: "Apply source" }).click();
  await page.waitForSelector(".source-dialog", { state: "detached" });
  await page.waitForSelector(".eer-entity");

  await page.getByRole("button", { name: "Theme" }).click();
  await page.getByRole("button", { name: /Classic\b/ }).first().click();
  const diagramBackground = await page.locator(".app").evaluate((element) =>
    getComputedStyle(element).getPropertyValue("--erd-canvas").trim(),
  );
  if (diagramBackground !== "#ffffff") {
    throw new Error(`Diagram theme did not apply: ${diagramBackground}`);
  }
  await page.getByRole("tab", { name: "App" }).click();
  await page.getByRole("button", { name: /Aero Dark/ }).first().click();
  const appBackground = await page.locator(".app").evaluate((element) =>
    getComputedStyle(element).getPropertyValue("--ui-background-top").trim(),
  );
  if (appBackground !== "#0c2028") throw new Error(`App theme did not apply: ${appBackground}`);
  const canvasColor = await page.locator(".app").evaluate((element) =>
    getComputedStyle(element).getPropertyValue("--erd-canvas").trim(),
  );
  if (canvasColor !== "#ffffff") {
    throw new Error(`App theme changed the diagram theme: ${canvasColor}`);
  }
  await page.locator(".theme-dialog button", { hasText: "Done" }).click();

  const downloadPromise = page.waitForEvent("download", { timeout: 10000 });
  await page.getByRole("button", { name: "File", exact: true }).click();
  await page.getByRole("menuitem", { name: /Export whole diagram as PNG/ }).click();
  const download = await downloadPromise;
  if (!download.suggestedFilename().endsWith(".png")) {
    throw new Error(`Unexpected download: ${download.suggestedFilename()}`);
  }

  await page.waitForTimeout(500);
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForSelector(".eer-entity", { timeout: 10000 });
  const nodeCount = await page.locator(".react-flow__node").count();
  if (nodeCount < 3) throw new Error(`Persistence failed; ${nodeCount} nodes after reload`);

  if (errors.length) throw new Error(errors.join("\n"));

  console.log("Smoke test passed:", {
    nodeCount,
    download: download.suggestedFilename(),
    theme: canvasColor,
  });
} finally {
  await browser.close();
}

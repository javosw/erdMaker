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

const edge = () => page.locator('.react-flow__edge[data-id^="extension-child-"]');
const edgePoint = async () => {
  const box = await edge().locator(".react-flow__edge-interaction").boundingBox();
  if (!box) throw new Error("No bounding box for the specialization connection.");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

const storedExtension = async () =>
  page.evaluate(() => {
    const stored = localStorage.getItem("erdmaker.offline.workspace.v1");
    const document = stored ? JSON.parse(stored).document : null;
    return document?.nodes.find((item) => item.kind === "extension") ?? null;
  });

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "networkidle" });

  await page.getByRole("button", { name: "File", exact: true }).click();
  await page.getByRole("menuitem", { name: /Load example/ }).click();
  await page.waitForTimeout(500);

  // Extend Author with Book as its specialization child.
  await page.locator('.react-flow__node[data-id="entity-1"] .eer-entity').dblclick();
  await page.waitForSelector(".inspector-popup");
  await page.locator(".inspector-popup .add-node-button", { hasText: "Extend" }).click();
  await page.waitForSelector(".eer-extension");
  await page.locator(".inspector-popup .inspector-kicker", { hasText: "Extension" }).waitFor();
  await page
    .locator(".inspector-popup label", { hasText: "Type" })
    .locator("select")
    .selectOption("specialize");
  await page.waitForTimeout(120);
  await page
    .locator(".inspector-popup .inline-check", { hasText: "Book" })
    .locator("input")
    .check();
  await page.waitForTimeout(250);
  await page.locator(".inspector-popup button[title='Close']").click();
  await page.waitForTimeout(250);

  if ((await edge().count()) !== 1) {
    throw new Error("The specialization connection was not created.");
  }

  let point = await edgePoint();
  const edgeHalo = edge().locator(".eer-edge-halo");
  if ((await edgeHalo.count()) !== 1) {
    throw new Error("The specialization connection has no halo path.");
  }
  await page.mouse.move(point.x, point.y);
  await page.waitForTimeout(180);
  const hoverHaloOpacity = await edgeHalo.evaluate((element) =>
    Number(getComputedStyle(element).opacity),
  );
  if (hoverHaloOpacity !== 1) {
    throw new Error(`Specialization halo did not appear on hover: ${hoverHaloOpacity}`);
  }

  await page.mouse.dblclick(point.x, point.y);
  await page.waitForSelector(".connection-popup");
  const selectedHaloOpacity = await edgeHalo.evaluate((element) =>
    Number(getComputedStyle(element).opacity),
  );
  if (selectedHaloOpacity !== 1) {
    throw new Error(`Specialization halo did not stay visible when selected: ${selectedHaloOpacity}`);
  }
  const status = await page.locator(".status-bar").innerText();
  if (!status.includes("1 extension connection selected")) {
    throw new Error(`The specialization connection was not selected: ${status}`);
  }
  if ((await page.locator(".react-flow__edge.selected").count()) !== 1) {
    throw new Error("The specialization connection has no selected styling.");
  }
  const details = (await page.locator(".connection-popup").innerText()).toLowerCase();
  for (const expected of [
    "specialization connection",
    "author",
    "book",
    "parent entity",
    "child entity",
    "specialization",
    "partial",
    "disjoint",
    "delete connection",
  ]) {
    if (!details.includes(expected)) {
      throw new Error(`Missing specialization detail: ${expected}`);
    }
  }

  await page.locator(".connection-popup-delete").click();
  await page.waitForTimeout(250);
  if ((await edge().count()) !== 0) {
    throw new Error("The specialization connection was not deleted.");
  }
  if ((await storedExtension())?.childIds?.includes("entity-2")) {
    throw new Error("The deleted specialization child is still stored.");
  }

  await page.getByTitle("Undo (Ctrl/Cmd+Z)").click();
  await page.waitForTimeout(300);
  if ((await edge().count()) !== 1) {
    throw new Error("Undo did not restore the specialization connection.");
  }
  if (!(await storedExtension())?.childIds?.includes("entity-2")) {
    throw new Error("Undo did not restore the specialization child.");
  }

  point = await edgePoint();
  await page.mouse.dblclick(point.x, point.y);
  await page.waitForSelector(".connection-popup");
  await page.keyboard.press("Delete");
  await page.waitForTimeout(250);
  if ((await edge().count()) !== 0) {
    throw new Error("Delete did not remove the selected specialization connection.");
  }
  await page.getByTitle("Undo (Ctrl/Cmd+Z)").click();
  await page.waitForTimeout(300);

  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Specialization connection smoke passed", {
    selected: status.includes("1 extension connection selected"),
    popupDetails: details.length,
    deleteRestored: true,
  });
} finally {
  await browser.close();
}

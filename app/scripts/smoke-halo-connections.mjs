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

const node = (id) => page.locator(`.react-flow__node[data-id="${id}"]`);

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await addNodeFromCanvas(page, "Entity", 450, 450);
  await addNodeFromCanvas(page, "Relationship", 700, 450);
  await addNodeFromCanvas(page, "Entity", 950, 300);
  await page.keyboard.press("Escape");

  // Move the second entity away so the halo drags are unambiguous.
  const second = await node("entity-2").locator(".eer-entity").boundingBox();
  if (!second) throw new Error("No second entity box");
  await page.mouse.move(second.x + second.width / 2, second.y + second.height / 2);
  await page.mouse.down();
  await page.mouse.move(second.x + second.width / 2 + 250, second.y + second.height / 2 + 200, {
    steps: 10,
  });
  await page.mouse.up();
  await page.waitForTimeout(200);

  if ((await page.locator(".eer-handle").count()) !== 0) {
    throw new Error("Old visible handles are still rendered.");
  }
  if ((await page.locator(".eer-halo-handle").count()) < 3) {
    throw new Error("Halo handles were not rendered.");
  }
  const sharpHalos = await page.locator(".eer-halo-visible").evaluateAll((elements) =>
    elements.every((element) => {
      const style = getComputedStyle(element);
      return style.strokeLinejoin === "miter" && style.strokeMiterlimit === "10";
    }),
  );
  if (!sharpHalos) {
    throw new Error("Selection halos still use rounded joins.");
  }

  const entityBox = await node("entity-1").locator(".eer-entity").boundingBox();
  if (!entityBox) throw new Error("No entity box");
  await page.mouse.move(entityBox.x + entityBox.width - 1, entityBox.y + entityBox.height / 2);
  await page.waitForTimeout(150);
  const hoverOpacity = await node("entity-1")
    .locator(".eer-halo-visible")
    .evaluate((element) => getComputedStyle(element).opacity);
  if (hoverOpacity !== "1") throw new Error(`Halo did not appear on hover: ${hoverOpacity}`);
  await page.evaluate(() =>
    document.querySelector(".react-flow")?.classList.add("exporting"),
  );
  const exportOpacity = await node("entity-1")
    .locator(".eer-halo-visible")
    .evaluate((element) => getComputedStyle(element).opacity);
  await page.evaluate(() =>
    document.querySelector(".react-flow")?.classList.remove("exporting"),
  );
  if (exportOpacity !== "0") {
    throw new Error(`Halo was not hidden during export: ${exportOpacity}`);
  }

  // Relationship -> entity connection through the halo borders.
  const relBox = await node("relationship-1").locator(".eer-relationship").boundingBox();
  if (!relBox) throw new Error("No relationship box");
  await page.mouse.move(relBox.x + 2, relBox.y + relBox.height / 2);
  await page.waitForTimeout(100);
  await page.mouse.down();
  await page.waitForTimeout(120);
  await page.mouse.move(
    entityBox.x + entityBox.width - 2,
    entityBox.y + entityBox.height / 2,
    { steps: 12 },
  );
  await page.waitForTimeout(200);
  const targetHalos = await page.locator(".eer-halo-visible.is-target").count();
  if (targetHalos < 2) throw new Error(`Expected both entities to highlight, got ${targetHalos}`);
  await page.mouse.up();
  await page.waitForTimeout(300);
  if (!(await page.locator(".status-bar").innerText()).includes("1 connection")) {
    throw new Error("Relationship halo connection was not created.");
  }

  // Extension creation confirms in place for one pulse, then opens the new inspector.
  await node("entity-1").locator(".eer-entity").dblclick();
  await page.waitForSelector(".inspector-popup");
  await page.waitForTimeout(350);
  await page.locator(".inspector-popup .add-node-button", { hasText: "Extend" }).click();
  await page.waitForSelector(".eer-extension");
  if ((await page.locator(".inspector-added").count()) !== 0) {
    throw new Error("The old add-feedback pill is still present.");
  }
  const confirmedButton = await page.locator(".inspector-popup .add-node-button.is-confirmed").count();
  if (confirmedButton !== 1) throw new Error("Missing in-place add confirmation.");
  if ((await page.locator(".inspector-popup .add-node-button.is-confirmed .lucide-check").count()) !== 1) {
    throw new Error("The add button did not switch to a check icon.");
  }
  if ((await page.locator(".eer-extension.is-just-added").count()) !== 1) {
    throw new Error("The new extension did not receive the pulse class.");
  }
  const pulseDuration = await page
    .locator(".eer-extension.is-just-added")
    .evaluate((element) => getComputedStyle(element).animationDuration);
  if (pulseDuration !== "0.24s") {
    throw new Error(`Unexpected add-pulse duration: ${pulseDuration}`);
  }
  await page.locator(".inspector-popup .inspector-kicker", { hasText: "Extension" }).waitFor();
  await page
    .locator(".inspector-popup label", { hasText: "Type" })
    .locator("select")
    .selectOption("specialize");
  await page.waitForTimeout(120);
  await page.locator(".inspector-popup button[title='Close']").click();

  // Extension -> entity adds a child, not a new parent.
  const extBox = await page.locator(".eer-extension").first().boundingBox();
  if (!extBox) throw new Error("No extension box");
  const childBox = await node("entity-2").locator(".eer-entity").boundingBox();
  if (!childBox) throw new Error("No child entity box");
  await page.mouse.move(extBox.x + extBox.width - 1, extBox.y + extBox.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(120);
  await page.mouse.move(childBox.x + 2, childBox.y + childBox.height / 2, { steps: 12 });
  await page.waitForTimeout(200);
  if ((await page.locator(".eer-halo-visible.is-target").count()) !== 1) {
    throw new Error("The extension did not highlight its valid child.");
  }
  await page.mouse.up();
  await page.waitForTimeout(500);

  const stored = await page.evaluate(() =>
    localStorage.getItem("erdmaker.offline.workspace.v1"),
  );
  const document = stored ? JSON.parse(stored).document : null;
  const extension = document?.nodes.find((item) => item.kind === "extension");
  if (!extension?.childIds?.includes("entity-2")) {
    throw new Error("Extension child was not added.");
  }
  if (extension.parentId !== "entity-1") {
    throw new Error("The extension parent changed unexpectedly.");
  }

  // Associative entity: rectangle outside + diamond inside.
  await node("entity-1").locator(".eer-entity").dblclick();
  await page.waitForSelector(".inspector-popup");
  await page
    .locator(".inspector-popup .radio-chip", { hasText: "associative" })
    .locator("input")
    .check();
  await page.waitForTimeout(200);
  const associative = await node("entity-1").locator(".eer-entity").evaluate((element) => {
    const rect = element.querySelector('svg rect[fill^="url("]');
    const diamond = element.querySelector("svg polygon");
    const rectBox = rect?.getBBox();
    const diamondBox = diamond?.getBBox();
    const diamondTouchesRect =
      Boolean(rectBox && diamondBox) &&
      Math.abs(rectBox.x - diamondBox.x) < 0.01 &&
      Math.abs(rectBox.y - diamondBox.y) < 0.01 &&
      Math.abs(rectBox.width - diamondBox.width) < 0.01 &&
      Math.abs(rectBox.height - diamondBox.height) < 0.01;
    return {
      outerRect: element.querySelectorAll('rect[fill^="url("]').length,
      innerDiamond: element.querySelectorAll("polygon").length,
      diamondTouchesRect,
    };
  });
  if (
    associative.outerRect < 1 ||
    associative.innerDiamond < 1 ||
    !associative.diamondTouchesRect
  ) {
    throw new Error(`Associative shape is incomplete: ${JSON.stringify(associative)}`);
  }

  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Halo/extension/associative smoke passed", {
    relationshipTargets: targetHalos,
    extensionChild: extension.childIds,
    associative,
  });
} finally {
  await browser.close();
}

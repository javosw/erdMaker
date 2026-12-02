import { chromium } from "playwright-core";
import { addNodeFromCanvas, assertNameSelected } from "./smoke-helpers.mjs";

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

const labelBox = () =>
  page.locator(".eer-label").evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return { width: Math.round(rect.width), height: Math.round(rect.height) };
  });

const handle = (name) =>
  page.evaluate((className) => {
    const element = [...document.querySelectorAll(".react-flow__resize-control")].find((item) =>
      item.className.includes(className),
    );
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  }, name);

const textState = () =>
  page.locator(".eer-label-text").evaluate((element) => ({
    className: element.className,
    whiteSpace: getComputedStyle(element).whiteSpace,
    scrollWidth: element.scrollWidth,
    clientWidth: element.clientWidth,
    scrollHeight: element.scrollHeight,
    clientHeight: element.clientHeight,
    scrollTop: element.scrollTop,
    scrollLeft: element.scrollLeft,
  }));

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.waitForSelector(".toolbar");

  await addNodeFromCanvas(page, "Label", 600, 400, { keepInspector: true });
  await page.locator(".inspector-popup .inspector-kicker", { hasText: "Label" }).waitFor();
  const labelName = await assertNameSelected(page, "<New>");
  await page.locator(".inspector-popup button[title='Close']").click();
  await page.locator(".eer-label").click();

  const initialLabel = await page.locator(".eer-label").evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return { width: Math.round(rect.width), height: Math.round(rect.height) };
  });
  if (initialLabel.width !== 150 || initialLabel.height !== 40) {
    throw new Error(`Unexpected new-label size: ${JSON.stringify(initialLabel)}`);
  }
  const scrollbarStyle = await page.locator(".eer-label-text").evaluate((element) => ({
    barWidth: getComputedStyle(element).getPropertyValue("--erd-label-scrollbar-width").trim(),
    barThumb: getComputedStyle(element).getPropertyValue("--erd-label-scrollbar-thumb").trim(),
    barTrack: getComputedStyle(element).getPropertyValue("--erd-label-scrollbar-track").trim(),
  }));
  if (
    scrollbarStyle.barWidth !== "6px" ||
    !scrollbarStyle.barThumb ||
    !scrollbarStyle.barTrack
  ) {
    throw new Error(`Label scrollbars are not themeable: ${JSON.stringify(scrollbarStyle)}`);
  }

  const resizeControls = await page
    .locator(".eer-label .react-flow__resize-control")
    .count();
  const grips = await page.locator(".eer-label-resize-wedge").count();
  if (resizeControls !== 1 || grips !== 1) {
    throw new Error(`Expected one painted resize corner, got ${resizeControls} controls.`);
  }
  const border = await page.locator(".eer-label-surface").evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      width: Number.parseFloat(style.borderTopWidth),
      style: style.borderTopStyle,
      color: style.borderTopColor,
    };
  });
  if (border.style === "none" || border.width <= 0 || border.color === "rgba(0, 0, 0, 0)") {
    throw new Error(`The label border is not visible: ${JSON.stringify(border)}`);
  }
  const haloMargins = await page.locator(".eer-label").evaluate((element) => {
    const label = element.getBoundingClientRect();
    const halo = element.querySelector(".eer-halo-visible")?.getBoundingClientRect();
    if (!halo) return null;
    return {
      top: label.top - halo.top,
      bottom: halo.bottom - label.bottom,
      left: label.left - halo.left,
      right: halo.right - label.right,
    };
  });
  if (
    !haloMargins ||
    Math.abs(haloMargins.top - haloMargins.bottom) > 0.5 ||
    Math.abs(haloMargins.left - haloMargins.right) > 0.5
  ) {
    throw new Error(`The label halo is not centred: ${JSON.stringify(haloMargins)}`);
  }
  const haloLayering = await page.locator(".eer-label").evaluate((element) => {
    const children = [...element.children];
    const halo = element.querySelector(".eer-halo-visual");
    const surface = element.querySelector(".eer-label-surface");
    return {
      haloBeforeSurface:
        Boolean(halo && surface) &&
        children.indexOf(halo) >= 0 &&
        children.indexOf(halo) < children.indexOf(surface),
      surfaceBackground: surface ? getComputedStyle(surface).backgroundColor : "",
      surfaceBorderWidth: surface ? getComputedStyle(surface).borderTopWidth : "",
    };
  });
  if (
    !haloLayering.haloBeforeSurface ||
    !haloLayering.surfaceBackground ||
    haloLayering.surfaceBackground === "rgba(0, 0, 0, 0)" ||
    haloLayering.surfaceBorderWidth === "0px"
  ) {
    throw new Error(
      `The label border/background must paint above the halo: ${JSON.stringify(haloLayering)}`,
    );
  }
  const labelRect = await page.locator(".eer-label").boundingBox();
  const gripRect = await page.locator(".eer-label-resize-control").boundingBox();
  if (
    !labelRect ||
    !gripRect ||
    gripRect.x + gripRect.width > labelRect.x + labelRect.width + 0.5 ||
    gripRect.y + gripRect.height > labelRect.y + labelRect.height + 0.5
  ) {
    throw new Error(`The resize corner is outside the label: ${JSON.stringify({ labelRect, gripRect })}`);
  }
  const gripFill = await page
    .locator(".eer-label-resize-wedge path")
    .evaluate((element) => getComputedStyle(element).fill);
  if (gripFill === "none" || gripFill === "rgba(0, 0, 0, 0)") {
    throw new Error(`The resize corner is not painted: ${gripFill}`);
  }

  const initial = await labelBox();
  const bottomRight = await handle("bottom right handle");
  if (!bottomRight) throw new Error("The bottom-right resize handle is missing.");

  await page.mouse.move(bottomRight.x, bottomRight.y);
  await page.mouse.down();
  await page.mouse.move(bottomRight.x + 50, bottomRight.y + 30, { steps: 8 });
  const midResize = await labelBox();
  if (midResize.width <= initial.width || midResize.height <= initial.height) {
    throw new Error("The label does not resize live while dragging.");
  }
  await page.mouse.up();
  await page.waitForTimeout(120);

  await page.keyboard.press("Control+z");
  await page.waitForTimeout(120);
  const undone = await labelBox();
  if (undone.width !== initial.width || undone.height !== initial.height) {
    throw new Error(`Undo did not restore the label size: ${JSON.stringify(undone)}.`);
  }

  await page.locator(".eer-label").dblclick();
  await page.waitForSelector(".inspector-popup");
  const textarea = page.locator(".inspector-popup textarea");
  await textarea.fill("LastNameFirstNameMiddleName ".repeat(20));
  await textarea.blur();
  await page.waitForTimeout(120);

  const wrapped = await textState();
  if (wrapped.whiteSpace !== "pre-wrap" || wrapped.scrollHeight <= wrapped.clientHeight) {
    throw new Error(`Wrapped text did not overflow vertically: ${JSON.stringify(wrapped)}.`);
  }
  const verticalBar = page.locator(".eer-label-scrollbar.is-vertical");
  await verticalBar.waitFor();
  const verticalBox = await verticalBar.boundingBox();
  if (!verticalBox || Math.round(verticalBox.width) !== 6) {
    throw new Error(`The vertical label scrollbar is not 6 px: ${JSON.stringify(verticalBox)}`);
  }
  const railLabelBox = await page.locator(".eer-label").boundingBox();
  if (
    !railLabelBox ||
    railLabelBox.x + railLabelBox.width - (verticalBox.x + verticalBox.width) > 3
  ) {
    throw new Error(
      `The vertical label scrollbar is too far from the border: ${JSON.stringify({
        railLabelBox,
        verticalBox,
      })}`,
    );
  }
  const verticalWidthBeforeHover = verticalBox.width;
  const verticalThumbBox = await page
    .locator(".eer-label-scrollbar.is-vertical .eer-label-scrollbar-thumb")
    .boundingBox();
  if (!verticalThumbBox) throw new Error("The vertical label scrollbar thumb is missing.");
  await page.mouse.move(
    verticalThumbBox.x + verticalThumbBox.width / 2,
    verticalThumbBox.y + 2,
  );
  await page.waitForTimeout(150);
  const verticalBoxHover = await verticalBar.boundingBox();
  if (!verticalBoxHover || verticalBoxHover.width !== verticalWidthBeforeHover) {
    throw new Error("The vertical label scrollbar changed size on hover.");
  }
  const scrollBeforeDrag = (await textState()).scrollTop;
  await page.mouse.down();
  await page.mouse.move(
    verticalThumbBox.x + verticalThumbBox.width / 2,
    verticalThumbBox.y + 8,
    { steps: 4 },
  );
  await page.mouse.up();
  await page.waitForTimeout(120);
  const scrollAfterDrag = (await textState()).scrollTop;
  if (scrollAfterDrag <= scrollBeforeDrag) {
    throw new Error(
      `Dragging the label scrollbar thumb did not scroll: ${scrollBeforeDrag} -> ${scrollAfterDrag}.`,
    );
  }

  await page.locator(".inspector-popup input[type=checkbox]").last().click();
  await page.waitForTimeout(120);
  const nowrap = await textState();
  if (nowrap.whiteSpace !== "pre" || nowrap.scrollWidth <= nowrap.clientWidth) {
    throw new Error(`Unwrapped text did not overflow horizontally: ${JSON.stringify(nowrap)}.`);
  }
  const horizontalBar = page.locator(".eer-label-scrollbar.is-horizontal");
  await horizontalBar.waitFor();
  const horizontalBox = await horizontalBar.boundingBox();
  if (!horizontalBox || Math.round(horizontalBox.height) !== 6) {
    throw new Error(`The horizontal label scrollbar is not 6 px: ${JSON.stringify(horizontalBox)}`);
  }
  const horizontalLabelBox = await page.locator(".eer-label").boundingBox();
  if (
    !horizontalLabelBox ||
    horizontalLabelBox.y + horizontalLabelBox.height - (horizontalBox.y + horizontalBox.height) > 3
  ) {
    throw new Error(
      `The horizontal label scrollbar is too far from the border: ${JSON.stringify({
        horizontalLabelBox,
        horizontalBox,
      })}`,
    );
  }

  const viewportBefore = await page
    .locator(".react-flow__viewport")
    .evaluate((element) => element.getAttribute("style"));
  const textBox = await page.locator(".eer-label-text").boundingBox();
  await page.mouse.move(textBox.x + textBox.width / 2, textBox.y + textBox.height / 2);
  await page.mouse.wheel(0, 200);
  await page.waitForTimeout(150);
  const scrolled = await textState();
  const viewportAfter = await page
    .locator(".react-flow__viewport")
    .evaluate((element) => element.getAttribute("style"));
  if (scrolled.scrollLeft <= 0) {
    throw new Error("The wheel did not scroll the overflowing label text.");
  }
  if (viewportBefore !== viewportAfter) {
    throw new Error("The wheel over the label panned the canvas instead of scrolling the text.");
  }

  // With wrapping off, explicit newlines still overflow vertically and the
  // wheel must scroll that axis instead of forcing horizontal movement.
  await textarea.fill(
    Array.from(
      { length: 14 },
      (_, index) => `Line ${index + 1} with enough text to keep the label busy.`,
    ).join("\n"),
  );
  await textarea.blur();
  await page.waitForTimeout(150);
  await page.locator(".eer-label-text").evaluate((element) => {
    element.scrollTop = 0;
    element.scrollLeft = 0;
  });
  const nowrapMultiline = await textState();
  if (nowrapMultiline.scrollHeight <= nowrapMultiline.clientHeight) {
    throw new Error(
      `Unwrapped multiline text did not overflow vertically: ${JSON.stringify(nowrapMultiline)}.`,
    );
  }
  await page.mouse.move(textBox.x + textBox.width / 2, textBox.y + textBox.height / 2);
  await page.mouse.wheel(0, 200);
  await page.waitForTimeout(150);
  const scrolledVertically = await textState();
  if (scrolledVertically.scrollTop <= 0) {
    throw new Error(
      `The wheel did not scroll the unwrapped label vertically: ${scrolledVertically.scrollTop}.`,
    );
  }
  const verticalWheelRatio = scrolledVertically.scrollTop / scrolled.scrollLeft;
  if (verticalWheelRatio >= 1 || verticalWheelRatio < 0.15) {
    throw new Error(
      `The vertical label wheel is not slower than the horizontal reference: ${verticalWheelRatio}.`,
    );
  }

  await page.locator(".eer-label-text").evaluate((element) => {
    element.scrollTop = 0;
  });
  const verticalRailBox = await verticalBar.boundingBox();
  if (!verticalRailBox) throw new Error("The vertical label scrollbar disappeared.");
  await page.mouse.move(
    verticalRailBox.x + verticalRailBox.width / 2,
    verticalRailBox.y + verticalRailBox.height / 2,
  );
  await page.mouse.wheel(0, 200);
  await page.waitForTimeout(150);
  const railScrolled = await textState();
  if (railScrolled.scrollTop <= 0) {
    throw new Error("The wheel over the vertical label rail did not scroll.");
  }
  const railWheelRatio = railScrolled.scrollTop / scrolled.scrollLeft;
  if (Math.abs(railWheelRatio - verticalWheelRatio) > 0.02) {
    throw new Error(
      `The rail wheel does not match the text wheel sensitivity: ${railWheelRatio} vs ${verticalWheelRatio}.`,
    );
  }

  await page.locator(".inspector-popup button[title='Close']").click();
  await page.waitForTimeout(100);
  for (let index = 0; index < 4; index += 1) {
    await page.locator(".react-flow__controls-zoomout").click();
    await page.waitForTimeout(80);
  }
  const zoomedLabel = await page.locator(".eer-label").boundingBox();
  const zoomedGrip = await page.locator(".eer-label-resize-control").boundingBox();
  if (!zoomedLabel || !zoomedGrip) {
    throw new Error("The zoomed label or its resize corner is not measurable.");
  }
  if (
    zoomedGrip.x + zoomedGrip.width > zoomedLabel.x + zoomedLabel.width + 0.5 ||
    zoomedGrip.y + zoomedGrip.height > zoomedLabel.y + zoomedLabel.height + 0.5
  ) {
    throw new Error(
      `The resize corner escaped the zoomed label: ${JSON.stringify({ zoomedLabel, zoomedGrip })}`,
    );
  }
  if (
    !gripRect ||
    !(zoomedGrip.width < gripRect.width * 0.75) ||
    zoomedGrip.width <= 0
  ) {
    throw new Error(
      `The resize corner did not shrink with the label: ${JSON.stringify({
        initialGrip: gripRect,
        zoomedGrip,
      })}`,
    );
  }

  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Label smoke passed", {
    labelName,
    scrollbarStyle,
    vertical: verticalBox,
    horizontal: horizontalBox,
    haloMargins,
    haloLayering,
    verticalWheelRatio,
    railWheelRatio,
    scrollAfterDrag,
    initial,
    midResize,
    nowrap: { width: nowrap.scrollWidth, client: nowrap.clientWidth },
    scrollLeft: scrolled.scrollLeft,
    zoomedGrip: { width: zoomedGrip.width, height: zoomedGrip.height },
  });
} finally {
  await browser.close();
}

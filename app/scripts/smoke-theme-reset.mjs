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

const legacyTheme = {
  id: "legacy-dark",
  name: "Legacy Dark",
  revision: 3,
  canvas: "#000000",
  grid: "#333333",
  entityFill: "#3b3418",
  entityFillAlt: "#3b3418",
  entityStroke: "#f4d06f",
  entityText: "#ffeaa7",
  relationshipFill: "#123842",
  relationshipFillAlt: "#123842",
  relationshipStroke: "#67d7e8",
  attributeFill: "#3b1c1b",
  attributeFillAlt: "#3b1c1b",
  attributeStroke: "#ff9b8e",
  extensionFill: "#172b31",
  extensionFillAlt: "#172b31",
  extensionStroke: "#9bd8e5",
  edge: "#ffffff",
  edgeSelected: "#22d3ee",
  labelFill: "#172b31",
  labelText: "#ffffff",
  selection: "#ff6b81",
  connectionHalo: "#67e8f9",
  accentLine: "#22d3ee",
  nodeRadius: 0,
  nodeBorderWidth: 1.5,
  connectionHaloWidth: 4,
  nodePadding: 4,
  labelRadius: 0,
  labelPadding: 6,
  edgeWidth: 2,
  edgeSelectedWidth: 2.5,
  cardinalityScale: 1,
  fontSize: 12,
  fontFamily: '"Inter", "Segoe UI", sans-serif',
  fontWeight: 600,
};

const workspace = {
  document: {
    version: 1,
    meta: { title: "Legacy dark", description: "", theme: legacyTheme },
    nodes: [
      {
        id: "entity-1",
        kind: "entity",
        name: "Entity",
        entityKind: "regular",
        x: 300,
        y: 300,
      },
    ],
    connections: [],
  },
  viewport: { x: 0, y: 0, zoom: 1 },
  fileName: "legacy-dark.erd.yaml",
};

const flowBackground = () =>
  page.locator(".react-flow").evaluate((element) => getComputedStyle(element).backgroundColor);

try {
  await page.addInitScript(
    ({ seededWorkspace }) => {
      if (sessionStorage.getItem("theme-reset-seeded")) return;
      localStorage.setItem(
        "erdmaker.offline.workspace.v1",
        JSON.stringify(seededWorkspace),
      );
      localStorage.setItem(
        "erdmaker.themes.v1",
        JSON.stringify({
          state: { appThemeId: "aero-compact-dark", userDiagramThemes: [] },
          version: 0,
        }),
      );
      sessionStorage.setItem("theme-reset-seeded", "1");
    },
    { seededWorkspace: workspace },
  );

  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.waitForSelector(".eer-entity");

  if ((await flowBackground()) !== "rgb(0, 0, 0)") {
    throw new Error("The legacy dark theme did not start on a black canvas.");
  }
  const banner = page.locator(".theme-update-banner");
  await banner.waitFor();
  const bannerText = await banner.textContent();
  if (!bannerText?.includes("Embedded theme")) {
    throw new Error(`Unexpected banner: ${bannerText}`);
  }

  await banner.getByRole("button", { name: /Use default theme/ }).click();
  await page.waitForTimeout(250);

  if ((await flowBackground()) !== "rgb(255, 255, 255)") {
    throw new Error("Use default theme did not repaint the canvas white.");
  }
  if ((await banner.count()) !== 0) {
    throw new Error("The embedded-theme banner did not disappear after applying the default.");
  }

  const stored = await page.evaluate(() => {
    const workspace = JSON.parse(
      localStorage.getItem("erdmaker.offline.workspace.v1"),
    );
    return workspace.document.meta.theme;
  });
  if (stored.id !== "classic-compact" || stored.canvas !== "#ffffff") {
    throw new Error(`The default theme was not persisted: ${JSON.stringify(stored)}`);
  }

  await page.reload({ waitUntil: "networkidle" });
  await page.waitForSelector(".eer-entity");
  if ((await flowBackground()) !== "rgb(255, 255, 255)") {
    throw new Error("The default canvas did not survive a reload.");
  }

  if (errors.length) throw new Error(errors.join("\n"));
  console.log("Embedded theme reset passed", {
    initial: "#000000",
    final: "#ffffff",
    stored: stored.id,
  });
} finally {
  await browser.close();
}

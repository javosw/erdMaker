import { describe, expect, it } from "vitest";
import {
  APP_THEMES,
  DEFAULT_APP_THEME_ID,
  DEFAULT_DIAGRAM_THEME_ID,
  DIAGRAM_THEMES,
  getAppTheme,
  getDiagramTheme,
  normalizeDiagramTheme,
} from "./registry";
import {
  diagramThemeToFile,
  parseThemeFile,
} from "./schema";
import { getThemeUpdateStatus } from "./updates";
import { createEmptyDocument } from "../domain/document";
import { DIAGRAM_COLOR_FIELDS } from "../domain/theme";
import { parseDiagramYaml, serializeDiagramYaml } from "../domain/schema";
import { produce } from "immer";

const HIGH_CONTRAST_IDS = [
  "high-contrast-colorful",
  "high-contrast-colorful-dark",
  "high-contrast-reserved",
  "high-contrast-reserved-dark",
];

const NEW_THEME_IDS = [
  "black-white",
  "black-white-dark",
  "grayscale",
  "grayscale-dark",
  "paper",
  "paper-dark",
  "paper-color",
  "paper-color-dark",
];

function relativeLuminance(hex: string): number {
  const value = hex.replace("#", "");
  const channels = [0, 2, 4].map((offset) => {
    const channel = Number.parseInt(value.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(foreground: string, background: string): number {
  const foregroundLuminance = relativeLuminance(foreground);
  const backgroundLuminance = relativeLuminance(background);
  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);
  return (lighter + 0.05) / (darker + 0.05);
}

describe("theme registry", () => {
  it("ships the Classic, high-contrast, monochrome, grayscale and paper themes", () => {
    expect(APP_THEMES.map((theme) => theme.id).sort()).toEqual([
      "aero-compact",
      "aero-compact-dark",
      "black-white",
      "black-white-dark",
      "grayscale",
      "grayscale-dark",
      "high-contrast-colorful",
      "high-contrast-colorful-dark",
      "high-contrast-reserved",
      "high-contrast-reserved-dark",
      "paper",
      "paper-color",
      "paper-color-dark",
      "paper-dark",
    ]);
    expect(DIAGRAM_THEMES.map((theme) => theme.id).sort()).toEqual([
      "black-white",
      "black-white-dark",
      "classic-compact",
      "classic-compact-dark",
      "grayscale",
      "grayscale-dark",
      "high-contrast-colorful",
      "high-contrast-colorful-dark",
      "high-contrast-reserved",
      "high-contrast-reserved-dark",
      "paper",
      "paper-color",
      "paper-color-dark",
      "paper-dark",
    ]);
  });

  it("uses High Contrast Reserved as the default app theme", () => {
    expect(DEFAULT_APP_THEME_ID).toBe("high-contrast-reserved");
    expect(getAppTheme(DEFAULT_APP_THEME_ID).name).toBe("High Contrast Reserved");
    expect(DEFAULT_DIAGRAM_THEME_ID).toBe("classic-compact");
  });

  it("loads the bundled app themes", () => {
    expect(APP_THEMES.length).toBeGreaterThanOrEqual(6);
    expect(APP_THEMES.some((theme) => theme.id === "aero-compact")).toBe(true);
    expect(APP_THEMES.some((theme) => theme.id === "aero-compact-dark")).toBe(true);
    expect(getAppTheme("aero-compact-dark").mode).toBe("dark");
  });

  it("loads the bundled diagram themes", () => {
    expect(DIAGRAM_THEMES.length).toBeGreaterThanOrEqual(6);
    expect(getDiagramTheme("classic-compact").canvas).toBe("#ffffff");
    expect(getDiagramTheme("classic-compact").entityFill).toBe("#ffdd91");
    expect(getDiagramTheme("classic-compact-dark").canvas).toBe("#111318");
    expect(getDiagramTheme("classic-compact-dark").labelStroke).toBe("#d8e2ea");
    expect(getDiagramTheme("classic-compact-dark").labelResizeFill).toBe("#ff6b81");
  });

  it("loads the high-contrast app pairs with solid, compact chrome", () => {
    for (const id of HIGH_CONTRAST_IDS) {
      const theme = getAppTheme(id);
      expect(theme.id).toBe(id);
      expect(theme.uiRadius).toBe(0);
      expect(theme.uiBorderWidth).toBeGreaterThanOrEqual(1.5);
      expect(theme.uiAccentLineWidth).toBeGreaterThanOrEqual(2);
      expect(theme.uiPanelBlur).toBe(0);
    }
    expect(getAppTheme("high-contrast-colorful").mode).toBe("light");
    expect(getAppTheme("high-contrast-colorful-dark").mode).toBe("dark");
    expect(getAppTheme("high-contrast-reserved").mode).toBe("light");
    expect(getAppTheme("high-contrast-reserved-dark").mode).toBe("dark");
  });

  it("loads high-contrast diagram pairs with semantic colours", () => {
    for (const id of HIGH_CONTRAST_IDS) {
      const theme = getDiagramTheme(id);
      const fills = [
        theme.entityFill,
        theme.relationshipFill,
        theme.attributeFill,
        theme.extensionFill,
      ].map((colour) => colour.toLowerCase());
      expect(theme.id).toBe(id);
      expect(theme.nodeRadius).toBe(0);
      expect(theme.nodeBorderWidth).toBeGreaterThanOrEqual(2);
      expect(theme.edgeWidth).toBeGreaterThanOrEqual(2);
      expect(theme.fontWeight).toBeGreaterThanOrEqual(700);
      expect(new Set(fills).size).toBe(4);
    }

    // Dark high-contrast themes deliberately avoid pure black so the diagram
    // stays legible even with a dark application theme.
    expect(getDiagramTheme("high-contrast-colorful-dark").canvas).not.toBe("#000000");
    expect(getDiagramTheme("high-contrast-reserved-dark").canvas).not.toBe("#000000");
  });

  it("keeps high-contrast text readable on every node surface", () => {
    for (const id of HIGH_CONTRAST_IDS) {
      const theme = getDiagramTheme(id);
      const pairs: Array<[string, string]> = [
        [theme.entityText, theme.entityFill],
        [theme.relationshipStroke, theme.relationshipFill],
        [theme.attributeStroke, theme.attributeFill],
        [theme.extensionStroke, theme.extensionFill],
        [theme.labelText, theme.labelFill],
        [theme.edge, theme.canvas],
      ];
      for (const [foreground, background] of pairs) {
        expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(4.5);
      }
    }

    for (const id of HIGH_CONTRAST_IDS) {
      const theme = getAppTheme(id);
      expect(contrastRatio(theme.uiText, theme.uiPanel)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(theme.uiMuted, theme.uiPanel)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("ships a pure black-and-white pair for both scopes", () => {
    const appColorKeys: Array<keyof ReturnType<typeof getAppTheme>> = [
      "uiBackground",
      "uiBackgroundTop",
      "uiBackgroundBottom",
      "uiPanel",
      "uiPanelTop",
      "uiPanelBottom",
      "uiText",
      "uiMuted",
      "uiBorder",
      "uiAccent",
      "uiAccentText",
      "uiAccentLine",
    ];
    for (const id of ["black-white", "black-white-dark"]) {
      const diagram = getDiagramTheme(id);
      for (const field of DIAGRAM_COLOR_FIELDS) {
        expect(["#000000", "#ffffff"]).toContain(
          (diagram[field.key] as string).toLowerCase(),
        );
      }
      expect(diagram.canvasTexture).toBe("none");
      expect(diagram.nodeTexture).toBe("none");
      expect(diagram.textureStrength).toBe(0);

      const app = getAppTheme(id);
      for (const key of appColorKeys) {
        expect(["#000000", "#ffffff"]).toContain((app[key] as string).toLowerCase());
      }
    }
  });

  it("uses only neutral grays in the grayscale pair", () => {
    for (const id of ["grayscale", "grayscale-dark"]) {
      const theme = getDiagramTheme(id);
      for (const field of DIAGRAM_COLOR_FIELDS) {
        const value = (theme[field.key] as string).toLowerCase();
        const channels = [1, 3, 5].map((offset) => value.slice(offset, offset + 2));
        expect(new Set(channels).size).toBe(1);
      }
      expect(theme.canvasTexture).toBe("grain");
      expect(theme.nodeTexture).toBe("grain");
      expect(theme.textureStrength).toBeGreaterThan(0);
    }
  });

  it("uses paper textures in both paper families", () => {
    for (const id of ["paper", "paper-dark", "paper-color", "paper-color-dark"]) {
      const theme = getDiagramTheme(id);
      expect(theme.canvasTexture).toBe("paper");
      expect(theme.nodeTexture).toBe("paper");
      expect(theme.textureStrength).toBeGreaterThan(0);
    }
  });

  it("keeps the new theme text readable on every surface", () => {
    for (const id of NEW_THEME_IDS) {
      const theme = getDiagramTheme(id);
      const pairs: Array<[string, string]> = [
        [theme.entityText, theme.entityFill],
        [theme.relationshipStroke, theme.relationshipFill],
        [theme.attributeStroke, theme.attributeFill],
        [theme.extensionStroke, theme.extensionFill],
        [theme.labelText, theme.labelFill],
        [theme.edge, theme.canvas],
      ];
      for (const [foreground, background] of pairs) {
        expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(4.5);
      }

      const app = getAppTheme(id);
      expect(contrastRatio(app.uiText, app.uiPanel)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(app.uiMuted, app.uiPanel)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("normalizes older themes with the connection-halo and label-border defaults", () => {
    const {
      connectionHalo,
      connectionHaloWidth,
      labelStroke,
      labelResizeFill,
      labelResizeSize,
      ...older
    } = getDiagramTheme("classic-compact");
    const normalized = normalizeDiagramTheme(older);
    expect(normalized.connectionHalo).toBe("#2563eb");
    expect(normalized.connectionHaloWidth).toBe(4);
    expect(normalized.labelStroke).toBe(older.edge);
    expect(normalized.labelResizeFill).toBe(older.selection);
    expect(normalized.labelResizeSize).toBe(16);
    expect(connectionHalo.length).toBeGreaterThan(0);
    expect(connectionHaloWidth).toBeGreaterThan(0);
    expect(labelStroke).toBe("#1f2430");
    expect(labelResizeFill).toBe("#d62839");
    expect(labelResizeSize).toBe(16);
  });

  it("enforces the compact layout on every bundled theme", () => {
    for (const theme of APP_THEMES) {
      expect(theme.uiRadius).toBeLessThanOrEqual(2);
      expect(theme.uiBorderWidth).toBeLessThanOrEqual(2);
      expect(theme.uiSpaceMd).toBeLessThanOrEqual(12);
      expect(theme.uiToolbarHeight).toBeLessThanOrEqual(56);
    }
    for (const theme of DIAGRAM_THEMES) {
      expect(theme.connectionHalo.length).toBeGreaterThan(0);
      expect(theme.connectionHaloWidth).toBeGreaterThanOrEqual(1);
      expect(theme.connectionHaloWidth).toBeLessThanOrEqual(6);
      expect(theme.nodeRadius).toBeLessThanOrEqual(2);
      expect(theme.labelRadius).toBeLessThanOrEqual(2);
      expect(theme.nodeBorderWidth).toBeLessThanOrEqual(3);
      expect(theme.nodePadding).toBeLessThanOrEqual(8);
    }
  });
});

describe("theme file codec", () => {
  it("round-trips a diagram theme with its compact metrics", () => {
    const theme = getDiagramTheme("classic-compact");
    const file = diagramThemeToFile(theme);
    const parsed = parseThemeFile(JSON.stringify(file));
    expect(parsed.scope).toBe("diagram");
    expect(parsed.theme).toEqual(theme);
  });

  it("round-trips the surface texture tokens", () => {
    const theme = getDiagramTheme("paper");
    const file = diagramThemeToFile(theme);
    const parsed = parseThemeFile(JSON.stringify(file));
    expect(parsed.scope).toBe("diagram");
    if (parsed.scope !== "diagram") throw new Error("Unexpected theme scope.");
    expect(parsed.theme).toEqual(theme);
    expect(parsed.theme.canvasTexture).toBe("paper");
    expect(parsed.theme.nodeTexture).toBe("paper");
    expect(parsed.theme.textureStrength).toBeGreaterThan(0);
  });

  it("rejects invalid theme files", () => {
    expect(() =>
      parseThemeFile(
        JSON.stringify({
          version: 1,
          scope: "diagram",
          id: "bad",
          name: "Bad",
          tokens: { canvas: "#fff" },
        }),
      ),
    ).toThrow(/Invalid theme file/);
  });

  it("adds label border and resize tokens to theme files that predate them", () => {
    const theme = getDiagramTheme("classic-compact");
    const file = diagramThemeToFile(theme);
    delete file.tokens.labelStroke;
    delete file.tokens.labelResizeFill;
    delete file.tokens.labelResizeSize;
    const parsed = parseThemeFile(JSON.stringify(file));
    if (parsed.scope !== "diagram") throw new Error("Unexpected theme scope.");
    expect(parsed.theme.labelStroke).toBe(theme.edge);
    expect(parsed.theme.labelResizeFill).toBe(theme.selection);
    expect(parsed.theme.labelResizeSize).toBe(16);
  });

  it("migrates an old diagram theme without losing its colors", () => {
    const migrated = normalizeDiagramTheme({
      id: "classic",
      name: "Classic",
      entityFill: "#ffdd91",
      relationshipFill: "#94dfea",
      attributeFill: "#ff9b8e",
      uiBackground: "#f4f6fa",
    });
    expect(migrated.entityFill).toBe("#ffdd91");
    expect(migrated.relationshipFill).toBe("#94dfea");
    expect(migrated.attributeFill).toBe("#ff9b8e");
    expect(migrated.nodeRadius).toBe(0);
    expect(migrated.labelPadding).toBeGreaterThan(0);
  });
});


describe("diagram theme updates", () => {
  it("reports the current theme when revision and tokens match", () => {
    const theme = getDiagramTheme("classic-compact");
    expect(getThemeUpdateStatus(theme, [theme]).kind).toBe("current");
  });

  it("reports an update when the library revision is newer", () => {
    const current = getDiagramTheme("classic-compact");
    const updated = { ...current, revision: current.revision + 1 };
    const status = getThemeUpdateStatus(current, [updated]);
    expect(status.kind).toBe("update-available");
    expect(status.libraryTheme?.revision).toBe(updated.revision);
  });

  it("reports an embedded theme when the id is not in the library", () => {
    const theme = { ...getDiagramTheme("classic-compact"), id: "private-theme" };
    expect(getThemeUpdateStatus(theme, DIAGRAM_THEMES).kind).toBe("embedded");
  });

  it("reports a modified snapshot when tokens differ at the same revision", () => {
    const theme = getDiagramTheme("classic-compact");
    const modified = { ...theme, entityFill: "#000000" };
    expect(getThemeUpdateStatus(modified, [theme]).kind).toBe("modified");
  });

  it("keeps the document theme revision when saving after a library update", () => {
    const document = createEmptyDocument("Update test");
    const embeddedRevision = document.meta.theme.revision;
    const updatedLibraryTheme = {
      ...getDiagramTheme("classic-compact"),
      revision: embeddedRevision + 1,
      entityFill: "#fefefe",
    };

    const afterNodeEdit = produce(document, (draft) => {
      draft.nodes.push({
        id: "entity-1",
        kind: "entity",
        name: "Untitled",
        entityKind: "regular",
        x: 10,
        y: 10,
      });
    });

    const reopened = parseDiagramYaml(serializeDiagramYaml(afterNodeEdit));
    expect(reopened.meta.theme.revision).toBe(embeddedRevision);
    expect(reopened.meta.theme.entityFill).toBe(document.meta.theme.entityFill);
    expect(getThemeUpdateStatus(reopened.meta.theme, [updatedLibraryTheme]).kind).toBe(
      "update-available",
    );
  });

  it("becomes current after an explicit manual apply", () => {
    const current = getDiagramTheme("classic-compact");
    const updated = { ...current, revision: current.revision + 1 };
    expect(getThemeUpdateStatus(current, [updated]).kind).toBe("update-available");
    expect(getThemeUpdateStatus(updated, [updated]).kind).toBe("current");
  });
});

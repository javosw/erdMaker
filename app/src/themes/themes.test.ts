import { describe, expect, it } from "vitest";
import {
  APP_THEMES,
  DEFAULT_APP_THEME_ID,
  DEFAULT_DIAGRAM_THEME_ID,
  DIAGRAM_THEMES,
  getAppTheme,
  getDiagramTheme,
  normalizeDiagramTheme,
  resolveAppThemeId,
} from "./registry";
import {
  diagramThemeToFile,
  parseThemeFile,
} from "./schema";
import { getThemeUpdateStatus } from "./updates";
import { createEmptyDocument } from "../domain/document";
import {
  DIAGRAM_COLOR_FIELDS,
  appThemeToCssVars,
  selectedNodeBorderWidth,
} from "../domain/theme";
import { parseDiagramYaml, serializeDiagramYaml } from "../domain/schema";
import { produce } from "immer";

const APP_ACCENT_IDS = ["joy", "joy-dark", "office", "office-dark"];

const DIAGRAM_OFFICE_IDS = ["office", "office-dark"];

const NEW_THEME_IDS = [
  "monochrome",
  "monochrome-dark",
  "grayscale",
  "grayscale-dark",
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
  it("ships the current app and diagram theme library", () => {
    expect(APP_THEMES.map((theme) => theme.id).sort()).toEqual([
      "aero-compact",
      "aero-compact-dark",
      "aero-flow",
      "aero-flow-dark",
      "grayscale",
      "grayscale-dark",
      "joy",
      "joy-dark",
      "lagoon-flat",
      "lagoon-flat-dark",
      "monochrome",
      "monochrome-dark",
      "office",
      "office-dark",
      "pop-flat",
      "pop-flat-dark",
    ]);
    expect(DIAGRAM_THEMES.map((theme) => theme.id).sort()).toEqual([
      "candy-flat",
      "candy-flat-dark",
      "classic",
      "classic-dark",
      "corporate",
      "corporate-dark",
      "grayscale",
      "grayscale-dark",
      "halogen",
      "halogen-dark",
      "monochrome",
      "monochrome-dark",
      "office",
      "office-dark",
    ]);
  });

  it("uses Office light for app and Classic light for diagrams", () => {
    expect(DEFAULT_APP_THEME_ID).toBe("office");
    expect(getAppTheme(DEFAULT_APP_THEME_ID).name).toBe("Office");
    expect(DEFAULT_DIAGRAM_THEME_ID).toBe("classic");
    expect(getDiagramTheme(DEFAULT_DIAGRAM_THEME_ID).name).toBe("Classic");
  });

  it("maps the previous theme ids to their current names", () => {
    expect(resolveAppThemeId("high-contrast-reserved")).toBe("office");
    expect(resolveAppThemeId("high-contrast-reserved-dark")).toBe("office-dark");
    expect(resolveAppThemeId("high-contrast-colorful")).toBe("joy");
    expect(resolveAppThemeId("high-contrast-colorful-dark")).toBe("joy-dark");
    expect(resolveAppThemeId("black-white")).toBe("monochrome");
    expect(resolveAppThemeId("black-white-dark")).toBe("monochrome-dark");
    expect(resolveAppThemeId("paper")).toBe("office");
    expect(getDiagramTheme("high-contrast-reserved").id).toBe("office");
    expect(getDiagramTheme("high-contrast-reserved-dark").id).toBe("office-dark");
    expect(getDiagramTheme("black-white").id).toBe("monochrome");
    expect(getDiagramTheme("classic-compact").id).toBe("classic");
    expect(getDiagramTheme("classic-compact-dark").id).toBe("classic-dark");
  });

  it("names the Candy diagram pair without the Flat suffix", () => {
    expect(getDiagramTheme("candy-flat").name).toBe("Candy");
    expect(getDiagramTheme("candy-flat-dark").name).toBe("Candy Dark");
  });

  it("uses the shortened app theme names while keeping their ids", () => {
    expect(getAppTheme("aero-compact").name).toBe("Aero");
    expect(getAppTheme("aero-compact-dark").name).toBe("Aero Dark");
    expect(getAppTheme("lagoon-flat").name).toBe("Lagoon");
    expect(getAppTheme("lagoon-flat-dark").name).toBe("Lagoon Dark");
    expect(getAppTheme("pop-flat").name).toBe("Pop");
    expect(getAppTheme("pop-flat-dark").name).toBe("Pop Dark");
  });

  it("loads the bundled app themes", () => {
    expect(APP_THEMES.length).toBe(16);
    expect(APP_THEMES.some((theme) => theme.id === "aero-compact")).toBe(true);
    expect(APP_THEMES.some((theme) => theme.id === "aero-compact-dark")).toBe(true);
    expect(getAppTheme("aero-compact-dark").mode).toBe("dark");
  });

  it("loads the bundled diagram themes", () => {
    expect(DIAGRAM_THEMES.length).toBe(14);
    expect(getDiagramTheme("classic").canvas).toBe("#ffffff");
    expect(getDiagramTheme("classic").entityFill).toBe("#ffdd91");
    expect(getDiagramTheme("classic-dark").canvas).toBe("#111318");
    expect(getDiagramTheme("classic-dark").labelStroke).toBe("#d8e2ea");
    expect(getDiagramTheme("classic-dark").labelResizeFill).toBe("#ff6b81");
  });

  it("uses a 2 px border and themeable square scrollbars on every diagram theme", () => {
    for (const theme of DIAGRAM_THEMES) {
      expect(theme.nodeBorderWidth).toBe(2);
      expect(theme.labelScrollbarWidth).toBeGreaterThanOrEqual(4);
      expect(theme.labelScrollbarThumb.length).toBeGreaterThan(0);
      expect(theme.labelScrollbarTrack.length).toBeGreaterThan(0);
    }
  });

  it("keeps exact selection borders unless the selection colour matches the stroke", () => {
    const classic = getDiagramTheme("classic");
    const monochrome = getDiagramTheme("monochrome");
    expect(selectedNodeBorderWidth(classic, classic.entityStroke, true)).toBe(2);
    expect(selectedNodeBorderWidth(classic, classic.entityStroke, false)).toBe(2);
    expect(selectedNodeBorderWidth(monochrome, monochrome.entityStroke, true)).toBe(3.2);
  });

  it("keeps Classic light borders contrasted with their shape fills", () => {
    const theme = getDiagramTheme("classic");
    const pairs: Array<[string, string]> = [
      [theme.entityStroke, theme.entityFill],
      [theme.relationshipStroke, theme.relationshipFill],
      [theme.attributeStroke, theme.attributeFill],
      [theme.extensionStroke, theme.extensionFill],
      [theme.labelStroke, theme.labelFill],
    ];
    for (const [foreground, background] of pairs) {
      expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("loads the Joy and Office app pairs with solid, compact chrome", () => {
    for (const id of APP_ACCENT_IDS) {
      const theme = getAppTheme(id);
      expect(theme.id).toBe(id);
      expect(theme.uiRadius).toBe(0);
      expect(theme.uiBorderWidth).toBeGreaterThanOrEqual(1.5);
      expect(theme.uiAccentLineWidth).toBeGreaterThanOrEqual(2);
      expect(theme.uiPanelBlur).toBe(0);
    }
    expect(getAppTheme("joy").mode).toBe("light");
    expect(getAppTheme("joy-dark").mode).toBe("dark");
    expect(getAppTheme("office").mode).toBe("light");
    expect(getAppTheme("office-dark").mode).toBe("dark");
  });

  it("loads the Office diagram pair with semantic colours", () => {
    for (const id of DIAGRAM_OFFICE_IDS) {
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

    // The dark Office canvas deliberately avoids pure black so the diagram
    // stays legible even with a dark application theme.
    expect(getDiagramTheme("office-dark").canvas).not.toBe("#000000");
  });

  it("keeps connection label text readable in every diagram theme", () => {
    for (const theme of DIAGRAM_THEMES) {
      expect(contrastRatio(theme.labelText, theme.labelFill)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keeps Office text readable on every node surface", () => {
    for (const id of DIAGRAM_OFFICE_IDS) {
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

    for (const id of APP_ACCENT_IDS) {
      const theme = getAppTheme(id);
      expect(contrastRatio(theme.uiText, theme.uiPanel)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(theme.uiMuted, theme.uiPanel)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("ships a pure monochrome pair for both scopes", () => {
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
      "uiSuccess",
      "uiMinimapBackground",
      "uiMinimapMask",
      "uiMinimapViewport",
    ];
    for (const id of ["monochrome", "monochrome-dark"]) {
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
      expect(theme.entityFillAlt).toBe(theme.entityFill);
      expect(theme.relationshipFillAlt).toBe(theme.relationshipFill);
      expect(theme.attributeFillAlt).toBe(theme.attributeFill);
      expect(theme.extensionFillAlt).toBe(theme.extensionFill);
    }
  });

  it("keeps the minimap nodes and viewport border legible on every app theme", () => {
    for (const theme of APP_THEMES) {
      expect(contrastRatio(theme.uiMinimapViewport, theme.uiMinimapBackground)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(theme.uiMinimapNode, theme.uiMinimapBackground)).toBeGreaterThanOrEqual(3);
      expect(theme.uiMinimapBorderWidth).toBeGreaterThanOrEqual(0.5);
      expect(theme.uiMinimapViewportWidth).toBeGreaterThanOrEqual(1);
    }
  });

  it("keeps the popup delete button readable on every app theme", () => {
    for (const theme of APP_THEMES) {
      expect(contrastRatio(theme.uiDangerText, theme.uiDanger)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("maps the app success token to the generated CSS variable", () => {
    const theme = getAppTheme("office");
    expect(theme.uiSuccess.length).toBeGreaterThan(0);
    expect(appThemeToCssVars(theme)["--ui-success"]).toBe(theme.uiSuccess);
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
    } = getDiagramTheme("classic");
    const normalized = normalizeDiagramTheme(older);
    expect(normalized.connectionHalo).toBe("#2563eb");
    expect(normalized.connectionHaloWidth).toBe(4);
    expect(normalized.labelStroke).toBe(older.edge);
    expect(normalized.labelResizeFill).toBe(older.selection);
    expect(normalized.labelResizeSize).toBe(16);
    expect(connectionHalo.length).toBeGreaterThan(0);
    expect(connectionHaloWidth).toBeGreaterThan(0);
    expect(labelStroke).toBe("#475569");
    expect(labelResizeFill).toBe("#d62839");
    expect(labelResizeSize).toBe(16);
  });

  it("ships the flat, flow and high-contrast theme pairs", () => {
    for (const id of ["pop-flat", "lagoon-flat"]) {
      const theme = getAppTheme(id);
      expect(theme.uiBackgroundTop).toBe(theme.uiBackgroundBottom);
      expect(theme.uiPanelTop).toBe(theme.uiPanelBottom);
    }
    expect(getAppTheme("aero-flow").uiTexture).toBe("flow");
    expect(getAppTheme("aero-flow-dark").uiTexture).toBe("flow");
    expect(getAppTheme("aero-flow").uiBackgroundTop).not.toBe(
      getAppTheme("aero-flow").uiBackgroundBottom,
    );

    for (const id of [
      "candy-flat",
      "candy-flat-dark",
      "corporate",
      "corporate-dark",
      "halogen",
      "halogen-dark",
    ]) {
      const theme = getDiagramTheme(id);
      expect(theme.entityFillAlt).toBe(theme.entityFill);
      expect(theme.relationshipFillAlt).toBe(theme.relationshipFill);
      expect(theme.attributeFillAlt).toBe(theme.attributeFill);
      expect(theme.extensionFillAlt).toBe(theme.extensionFill);
      expect(theme.canvasTexture).toBe("none");
      expect(theme.nodeTexture).toBe("none");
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

    for (const id of ["pop-flat", "pop-flat-dark", "aero-flow", "aero-flow-dark", "lagoon-flat", "lagoon-flat-dark"]) {
      const theme = getAppTheme(id);
      expect(contrastRatio(theme.uiText, theme.uiPanel)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(theme.uiMuted, theme.uiPanel)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keeps the selection box legible on every diagram theme", () => {
    for (const theme of DIAGRAM_THEMES) {
      expect(theme.selectionBoxWidth).toBeGreaterThanOrEqual(1);
      expect(contrastRatio(theme.selectionBoxStroke, theme.canvas)).toBeGreaterThanOrEqual(3);
    }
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
    const theme = getDiagramTheme("classic");
    const file = diagramThemeToFile(theme);
    const parsed = parseThemeFile(JSON.stringify(file));
    expect(parsed.scope).toBe("diagram");
    expect(parsed.theme).toEqual(theme);
  });

  it("round-trips the surface texture tokens", () => {
    const theme = {
      ...getDiagramTheme("grayscale"),
      id: "paper-texture-test",
      name: "Paper texture test",
      canvasTexture: "paper" as const,
      nodeTexture: "paper" as const,
      textureStrength: 0.16,
    };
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
    const theme = getDiagramTheme("classic");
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
    const theme = getDiagramTheme("classic");
    expect(getThemeUpdateStatus(theme, [theme]).kind).toBe("current");
  });

  it("reports an update when the library revision is newer", () => {
    const current = getDiagramTheme("classic");
    const updated = { ...current, revision: current.revision + 1 };
    const status = getThemeUpdateStatus(current, [updated]);
    expect(status.kind).toBe("update-available");
    expect(status.libraryTheme?.revision).toBe(updated.revision);
  });

  it("reports an embedded theme when the id is not in the library", () => {
    const theme = { ...getDiagramTheme("classic"), id: "private-theme" };
    expect(getThemeUpdateStatus(theme, DIAGRAM_THEMES).kind).toBe("embedded");
  });

  it("recognizes the previous Classic and Monochrome ids", () => {
    const classic = { ...getDiagramTheme("classic"), id: "classic-compact" };
    const monochrome = { ...getDiagramTheme("monochrome"), id: "black-white" };
    expect(getThemeUpdateStatus(classic, DIAGRAM_THEMES).kind).toBe("current");
    expect(getThemeUpdateStatus(monochrome, DIAGRAM_THEMES).kind).toBe("current");
  });

  it("reports a modified snapshot when tokens differ at the same revision", () => {
    const theme = getDiagramTheme("classic");
    const modified = { ...theme, entityFill: "#000000" };
    expect(getThemeUpdateStatus(modified, [theme]).kind).toBe("modified");
  });

  it("keeps the document theme revision when saving after a library update", () => {
    const document = createEmptyDocument("Update test");
    const embeddedRevision = document.meta.theme.revision;
    const updatedLibraryTheme = {
      ...getDiagramTheme(document.meta.theme.id),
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
    const current = getDiagramTheme("classic");
    const updated = { ...current, revision: current.revision + 1 };
    expect(getThemeUpdateStatus(current, [updated]).kind).toBe("update-available");
    expect(getThemeUpdateStatus(updated, [updated]).kind).toBe("current");
  });
});

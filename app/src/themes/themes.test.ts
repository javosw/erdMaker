import { describe, expect, it } from "vitest";
import {
  APP_THEMES,
  DIAGRAM_THEMES,
  getAppTheme,
  getDiagramTheme,
  normalizeDiagramTheme,
} from "./registry";
import {
  diagramThemeToFile,
  parseThemeFile,
} from "./schema";

describe("theme registry", () => {
  it("loads the bundled app themes", () => {
    expect(APP_THEMES.length).toBeGreaterThanOrEqual(4);
    expect(APP_THEMES.some((theme) => theme.id === "aero-compact")).toBe(true);
    expect(APP_THEMES.some((theme) => theme.id === "aero-compact-dark")).toBe(true);
    expect(getAppTheme("aero-compact-dark").mode).toBe("dark");
  });

  it("loads the bundled diagram themes", () => {
    expect(DIAGRAM_THEMES.length).toBeGreaterThanOrEqual(5);
    expect(DIAGRAM_THEMES.some((theme) => theme.id === "aero-compact")).toBe(true);
    expect(DIAGRAM_THEMES.some((theme) => theme.id === "aero-compact-dark")).toBe(true);
    expect(getDiagramTheme("aero-compact-dark").canvas).toBe("#0e1c22");
  });

  it("enforces the compact layout on every bundled theme", () => {
    for (const theme of APP_THEMES) {
      expect(theme.uiRadius).toBeLessThanOrEqual(2);
      expect(theme.uiBorderWidth).toBeLessThanOrEqual(2);
      expect(theme.uiSpaceMd).toBeLessThanOrEqual(12);
      expect(theme.uiToolbarHeight).toBeLessThanOrEqual(56);
    }
    for (const theme of DIAGRAM_THEMES) {
      expect(theme.nodeRadius).toBeLessThanOrEqual(2);
      expect(theme.labelRadius).toBeLessThanOrEqual(2);
      expect(theme.nodeBorderWidth).toBeLessThanOrEqual(3);
      expect(theme.nodePadding).toBeLessThanOrEqual(8);
    }
  });
});

describe("theme file codec", () => {
  it("round-trips a diagram theme with its compact metrics", () => {
    const theme = getDiagramTheme("aero-compact-dark");
    const file = diagramThemeToFile(theme);
    const parsed = parseThemeFile(JSON.stringify(file));
    expect(parsed.scope).toBe("diagram");
    expect(parsed.theme).toEqual(theme);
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

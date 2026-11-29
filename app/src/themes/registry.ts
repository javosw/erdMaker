import type { AppTheme, DiagramTheme } from "../domain/types";
import {
  appThemeFileSchema,
  appThemeFromFile,
  diagramThemeFileSchema,
  diagramThemeFromFile,
  diagramThemeTokensSchema,
  appThemeTokensSchema,
} from "./schema";

const appModules = import.meta.glob("./app/*.json", {
  eager: true,
  import: "default",
}) as Record<string, unknown>;

const diagramModules = import.meta.glob("./diagram/*.json", {
  eager: true,
  import: "default",
}) as Record<string, unknown>;

export const FALLBACK_APP_THEME: AppTheme = {
  id: "aero-compact",
  name: "Aero Compact",
  revision: 1,
  mode: "light",
  uiBackground: "#e9f8fc",
  uiBackgroundTop: "#f4fdff",
  uiBackgroundBottom: "#dff3fa",
  uiPanel: "#ffffff",
  uiPanelTop: "rgba(255,255,255,0.94)",
  uiPanelBottom: "rgba(235,250,255,0.88)",
  uiText: "#10313a",
  uiMuted: "#5b7a84",
  uiBorder: "#a9dce8",
  uiAccent: "#0891b2",
  uiAccentText: "#ffffff",
  uiAccentLine: "#7dd3e5",
  uiRadius: 0,
  uiBorderWidth: 1,
  uiAccentLineWidth: 1,
  uiToolbarHeight: 48,
  uiControlHeight: 28,
  uiSpaceXs: 4,
  uiSpaceSm: 6,
  uiSpaceMd: 8,
  uiFontSize: 12,
  uiFontFamily: '"Inter", "Segoe UI", sans-serif',
  uiPanelBlur: 10,
};

export const FALLBACK_DIAGRAM_THEME: DiagramTheme = {
  id: "aero-compact",
  name: "Aero Compact",
  revision: 3,
  canvas: "#f7fdff",
  grid: "#bfeaf3",
  entityFill: "#fff6c9",
  entityFillAlt: "#ffd86b",
  entityStroke: "#3b351a",
  entityText: "#2a250d",
  relationshipFill: "#e5fcff",
  relationshipFillAlt: "#8fe3f0",
  relationshipStroke: "#153d46",
  attributeFill: "#ffe9e3",
  attributeFillAlt: "#ff9b8e",
  attributeStroke: "#5b1f1b",
  extensionFill: "#ffffff",
  extensionFillAlt: "#e8fbff",
  extensionStroke: "#24454c",
  edge: "#24454c",
  edgeSelected: "#0891b2",
  labelFill: "#ffffff",
  labelText: "#12323b",
  selection: "#d62839",
  connectionHalo: "#0ea5e9",
  accentLine: "#7dd3e5",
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

function loadAppThemes(): AppTheme[] {
  const themes: AppTheme[] = [];
  for (const [path, raw] of Object.entries(appModules)) {
    const result = appThemeFileSchema.safeParse(raw);
    if (!result.success) {
      console.error(`Invalid app theme file ${path}`, result.error.issues);
      continue;
    }
    themes.push(appThemeFromFile(result.data));
  }
  return themes.length ? themes : [FALLBACK_APP_THEME];
}

function loadDiagramThemes(): DiagramTheme[] {
  const themes: DiagramTheme[] = [];
  for (const [path, raw] of Object.entries(diagramModules)) {
    const result = diagramThemeFileSchema.safeParse(raw);
    if (!result.success) {
      console.error(`Invalid diagram theme file ${path}`, result.error.issues);
      continue;
    }
    themes.push(diagramThemeFromFile(result.data));
  }
  return themes.length ? themes : [FALLBACK_DIAGRAM_THEME];
}

export const APP_THEMES: AppTheme[] = loadAppThemes();
export const DIAGRAM_THEMES: DiagramTheme[] = loadDiagramThemes();

export const DEFAULT_APP_THEME_ID = "aero-compact";
export const DEFAULT_DIAGRAM_THEME_ID = "aero-compact";

const APP_THEME_ALIASES: Record<string, string> = {
  classic: "classic-compact",
  paper: "paper-compact",
};

const DIAGRAM_THEME_ALIASES: Record<string, string> = {
  classic: "classic-compact",
  paper: "paper-compact",
  mono: "mono-compact",
  dark: "aero-compact-dark",
};

export function getAppTheme(id: string): AppTheme {
  const resolvedId = APP_THEME_ALIASES[id] ?? id;
  return (
    APP_THEMES.find((theme) => theme.id === resolvedId) ??
    APP_THEMES.find((theme) => theme.id === DEFAULT_APP_THEME_ID) ??
    FALLBACK_APP_THEME
  );
}

export function getDiagramTheme(id: string): DiagramTheme {
  const resolvedId = DIAGRAM_THEME_ALIASES[id] ?? id;
  return (
    DIAGRAM_THEMES.find((theme) => theme.id === resolvedId) ??
    DIAGRAM_THEMES.find((theme) => theme.id === DEFAULT_DIAGRAM_THEME_ID) ??
    FALLBACK_DIAGRAM_THEME
  );
}

export function normalizeAppTheme(value: unknown): AppTheme {
  if (!value || typeof value !== "object") return { ...FALLBACK_APP_THEME };
  const input = value as Record<string, unknown>;
  const parsed = appThemeTokensSchema.partial().safeParse(input);
  if (!parsed.success) return { ...FALLBACK_APP_THEME };
  return {
    ...FALLBACK_APP_THEME,
    ...parsed.data,
    id: typeof input.id === "string" ? input.id : FALLBACK_APP_THEME.id,
    name: typeof input.name === "string" ? input.name : FALLBACK_APP_THEME.name,
    revision:
      typeof input.revision === "number" ? input.revision : FALLBACK_APP_THEME.revision,
  };
}

export function normalizeDiagramTheme(value: unknown): DiagramTheme {
  if (!value || typeof value !== "object") return { ...FALLBACK_DIAGRAM_THEME };
  const input = value as Record<string, unknown>;
  const parsed = diagramThemeTokensSchema.partial().safeParse(input);
  if (!parsed.success) return { ...FALLBACK_DIAGRAM_THEME };
  return {
    ...FALLBACK_DIAGRAM_THEME,
    ...parsed.data,
    id: typeof input.id === "string" ? input.id : FALLBACK_DIAGRAM_THEME.id,
    name: typeof input.name === "string" ? input.name : FALLBACK_DIAGRAM_THEME.name,
    revision:
      typeof input.revision === "number"
        ? input.revision
        : FALLBACK_DIAGRAM_THEME.revision,
  };
}

export function slugifyThemeName(name: string): string {
  return (
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "custom-theme"
  );
}

export function uniqueThemeId(
  name: string,
  existingIds: Iterable<string>,
): string {
  const base = slugifyThemeName(name);
  const used = new Set(existingIds);
  if (!used.has(base)) return base;
  let index = 2;
  while (used.has(`${base}-${index}`)) index += 1;
  return `${base}-${index}`;
}

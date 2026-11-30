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
  id: "office",
  name: "Office",
  revision: 1,
  mode: "light",
  uiBackground: "#f8fafc",
  uiBackgroundTop: "#ffffff",
  uiBackgroundBottom: "#eef2f7",
  uiPanel: "#ffffff",
  uiPanelTop: "rgba(255,255,255,0.98)",
  uiPanelBottom: "rgba(248,250,252,0.98)",
  uiText: "#0f172a",
  uiMuted: "#475569",
  uiBorder: "#64748b",
  uiAccent: "#1d4ed8",
  uiAccentText: "#ffffff",
  uiAccentLine: "#1e40af",
  uiMinimapBackground: "#ffffff",
  uiMinimapMask: "rgba(15,23,42,0.16)",
  uiMinimapViewport: "#1d4ed8",
  uiRadius: 0,
  uiBorderWidth: 1.5,
  uiAccentLineWidth: 2,
  uiToolbarHeight: 48,
  uiControlHeight: 28,
  uiSpaceXs: 4,
  uiSpaceSm: 6,
  uiSpaceMd: 8,
  uiFontSize: 12,
  uiFontFamily: '"Inter", "Segoe UI", sans-serif',
  uiPanelBlur: 0,
};

export const FALLBACK_DIAGRAM_THEME: DiagramTheme = {
  id: "office",
  name: "Office",
  revision: 1,
  canvas: "#ffffff",
  grid: "#d7dde5",
  canvasTexture: "none",
  nodeTexture: "none",
  textureStrength: 0.14,
  entityFill: "#dbeafe",
  entityFillAlt: "#dbeafe",
  entityStroke: "#1e3a8a",
  entityText: "#172554",
  relationshipFill: "#fef3c7",
  relationshipFillAlt: "#fef3c7",
  relationshipStroke: "#78350f",
  attributeFill: "#ede9fe",
  attributeFillAlt: "#ede9fe",
  attributeStroke: "#4c1d95",
  extensionFill: "#dcfce7",
  extensionFillAlt: "#dcfce7",
  extensionStroke: "#14532d",
  edge: "#1f2937",
  edgeSelected: "#c1121f",
  labelFill: "#ffffff",
  labelStroke: "#1f2937",
  labelText: "#111827",
  labelResizeFill: "#c1121f",
  labelResizeSize: 16,
  selection: "#c1121f",
  connectionHalo: "#0f62fe",
  accentLine: "#0f62fe",
  nodeRadius: 0,
  nodeBorderWidth: 2,
  connectionHaloWidth: 4,
  nodePadding: 4,
  labelRadius: 0,
  labelPadding: 6,
  edgeWidth: 2.5,
  edgeSelectedWidth: 3,
  cardinalityScale: 1,
  fontSize: 12,
  fontFamily: '"Inter", "Segoe UI", sans-serif',
  fontWeight: 700,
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

export const APP_THEMES: AppTheme[] = loadAppThemes().sort((a, b) =>
  a.name.localeCompare(b.name),
);
export const DIAGRAM_THEMES: DiagramTheme[] = loadDiagramThemes().sort((a, b) =>
  a.name.localeCompare(b.name),
);

export const DEFAULT_APP_THEME_ID = "office";
export const DEFAULT_DIAGRAM_THEME_ID = "office";

const APP_THEME_ALIASES: Record<string, string> = {
  "high-contrast-reserved": "office",
  "high-contrast-reserved-dark": "office-dark",
  "high-contrast-colorful": "joy",
  "high-contrast-colorful-dark": "joy-dark",
};

const DIAGRAM_THEME_ALIASES: Record<string, string> = {
  classic: "classic-compact",
  "classic-dark": "classic-compact-dark",
  "high-contrast-reserved": "office",
  "high-contrast-reserved-dark": "office-dark",
};

export function resolveAppThemeId(id: string | undefined): string {
  const resolved = id ? APP_THEME_ALIASES[id] ?? id : DEFAULT_APP_THEME_ID;
  return APP_THEMES.some((theme) => theme.id === resolved)
    ? resolved
    : DEFAULT_APP_THEME_ID;
}

export function getAppTheme(id: string): AppTheme {
  const resolvedId = resolveAppThemeId(id);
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
    labelStroke:
      parsed.data.labelStroke ?? parsed.data.edge ?? FALLBACK_DIAGRAM_THEME.labelStroke,
    labelResizeFill:
      parsed.data.labelResizeFill ??
      parsed.data.selection ??
      FALLBACK_DIAGRAM_THEME.labelResizeFill,
    labelResizeSize:
      parsed.data.labelResizeSize ?? FALLBACK_DIAGRAM_THEME.labelResizeSize,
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

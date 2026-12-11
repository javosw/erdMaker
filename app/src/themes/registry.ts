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
  uiDanger: "#b91c1c",
  uiDangerText: "#ffffff",
  uiDangerHover: "#991b1b",
  uiDangerBorder: "#7f1d1d",
  uiSuccess: "#15803d",
  uiMinimapBackground: "#ffffff",
  uiMinimapBorder: "#64748b",
  uiMinimapBorderWidth: 1.5,
  uiMinimapRadius: 0,
  uiMinimapShadow: "#0f172a",
  uiMinimapNode: "#1d4ed8",
  uiMinimapNodeRadius: 0,
  uiMinimapMask: "rgba(15,23,42,0.16)",
  uiMinimapViewport: "#1d4ed8",
  uiMinimapViewportWidth: 2,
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
  uiTexture: "none",
};

export const FALLBACK_DIAGRAM_THEME: DiagramTheme = {
  id: "classic",
  name: "Classic",
  revision: 8,
  canvas: "#ffffff",
  grid: "#e5e9f0",
  canvasTexture: "none",
  nodeTexture: "none",
  textureStrength: 0.14,
  entityFill: "#ffdd91",
  entityFillAlt: "#ffdd91",
  entityStroke: "#8a5a00",
  entityText: "#1f2430",
  relationshipFill: "#94dfea",
  relationshipFillAlt: "#94dfea",
  relationshipStroke: "#155e75",
  attributeFill: "#ff9b8e",
  attributeFillAlt: "#ff9b8e",
  attributeStroke: "#7f1d1d",
  extensionFill: "#ffffff",
  extensionFillAlt: "#ffffff",
  extensionStroke: "#475569",
  edge: "#252b36",
  edgeSelected: "#2563eb",
  labelFill: "#ffffff",
  labelStroke: "#475569",
  labelText: "#1f2430",
  labelResizeFill: "#d62839",
  labelResizeSize: 16,
  labelScrollbarWidth: 6,
  labelScrollbarThumb: "#94a3b8",
  labelScrollbarTrack: "#f1f5f9",
  selection: "#d62839",
  selectionBoxStroke: "#2563eb",
  selectionBoxWidth: 2,
  connectionHalo: "#2563eb",
  accentLine: "#93c5fd",
  nodeRadius: 0,
  nodeBorderWidth: 2,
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

export const APP_THEMES: AppTheme[] = loadAppThemes().sort((a, b) =>
  a.name.localeCompare(b.name),
);
export const DIAGRAM_THEMES: DiagramTheme[] = loadDiagramThemes().sort((a, b) =>
  a.name.localeCompare(b.name),
);

export const DEFAULT_APP_THEME_ID = "office";
export const DEFAULT_DIAGRAM_THEME_ID = "classic";

const APP_THEME_ALIASES: Record<string, string> = {
  "high-contrast-reserved": "office",
  "high-contrast-reserved-dark": "office-dark",
  "high-contrast-colorful": "joy",
  "high-contrast-colorful-dark": "joy-dark",
  "black-white": "monochrome",
  "black-white-dark": "monochrome-dark",
};

const DIAGRAM_THEME_ALIASES: Record<string, string> = {
  "classic-compact": "classic",
  "classic-compact-dark": "classic-dark",
  executive: "halogen",
  "executive-dark": "halogen-dark",
  "high-contrast-reserved": "office",
  "high-contrast-reserved-dark": "office-dark",
  "black-white": "monochrome",
  "black-white-dark": "monochrome-dark",
};

export function resolveAppThemeId(id: string | undefined): string {
  const resolved = id ? APP_THEME_ALIASES[id] ?? id : DEFAULT_APP_THEME_ID;
  return APP_THEMES.some((theme) => theme.id === resolved)
    ? resolved
    : DEFAULT_APP_THEME_ID;
}

export function resolveDiagramThemeAlias(id: string): string {
  return DIAGRAM_THEME_ALIASES[id] ?? id;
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
  const resolvedId = resolveDiagramThemeAlias(id);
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
    selectionBoxStroke:
      parsed.data.selectionBoxStroke ??
      parsed.data.edgeSelected ??
      FALLBACK_DIAGRAM_THEME.selectionBoxStroke,
    selectionBoxWidth:
      parsed.data.selectionBoxWidth ?? FALLBACK_DIAGRAM_THEME.selectionBoxWidth,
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

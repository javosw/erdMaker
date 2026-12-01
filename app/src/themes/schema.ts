import { z } from "zod";
import type { AppTheme, DiagramTheme } from "../domain/types";

const color = z.string().min(1);
const texture = z.enum(["none", "paper", "grain"]);

export const appThemeTokensSchema = z.object({
  revision: z.number().int().min(1).default(1),
  mode: z.enum(["light", "dark"]),
  uiBackground: color,
  uiBackgroundTop: color,
  uiBackgroundBottom: color,
  uiPanel: color,
  uiPanelTop: color,
  uiPanelBottom: color,
  uiText: color,
  uiMuted: color,
  uiBorder: color,
  uiAccent: color,
  uiAccentText: color,
  uiAccentLine: color,
  uiMinimapBackground: color,
  uiMinimapMask: color,
  uiMinimapViewport: color,
  uiRadius: z.number().min(0).max(2),
  uiBorderWidth: z.number().min(0.5).max(2),
  uiAccentLineWidth: z.number().min(0).max(3),
  uiToolbarHeight: z.number().min(40).max(56),
  uiControlHeight: z.number().min(24).max(32),
  uiSpaceXs: z.number().min(2).max(6),
  uiSpaceSm: z.number().min(4).max(8),
  uiSpaceMd: z.number().min(6).max(12),
  uiFontSize: z.number().min(10).max(14),
  uiFontFamily: z.string().min(1),
  uiPanelBlur: z.number().min(0).max(20),
});

export const diagramThemeTokensSchema = z.object({
  revision: z.number().int().min(1).default(1),
  canvas: color,
  grid: color,
  canvasTexture: texture.default("none"),
  nodeTexture: texture.default("none"),
  textureStrength: z.number().min(0).max(0.3).default(0.14),
  entityFill: color,
  entityFillAlt: color,
  entityStroke: color,
  entityText: color,
  relationshipFill: color,
  relationshipFillAlt: color,
  relationshipStroke: color,
  attributeFill: color,
  attributeFillAlt: color,
  attributeStroke: color,
  extensionFill: color,
  extensionFillAlt: color,
  extensionStroke: color,
  edge: color,
  edgeSelected: color,
  labelFill: color,
  labelStroke: color.optional(),
  labelText: color,
  labelResizeFill: color.optional(),
  labelResizeSize: z.number().min(8).max(28).optional(),
  labelScrollbarWidth: z.number().min(4).max(24).default(6),
  labelScrollbarThumb: color.default("#94a3b8"),
  labelScrollbarTrack: color.default("#f1f5f9"),
  selection: color,
  connectionHalo: color.default("#2563eb"),
  accentLine: color,
  nodeRadius: z.number().min(0).max(2),
  nodeBorderWidth: z.number().min(0.5).max(3),
  connectionHaloWidth: z.number().min(1).max(6).default(4),
  nodePadding: z.number().min(2).max(8),
  labelRadius: z.number().min(0).max(2),
  labelPadding: z.number().min(2).max(10),
  edgeWidth: z.number().min(0.5).max(3),
  edgeSelectedWidth: z.number().min(0.5).max(4),
  cardinalityScale: z.number().min(0.7).max(1.5),
  fontSize: z.number().min(10).max(16),
  fontFamily: z.string().min(1),
  fontWeight: z.number().min(400).max(800),
});

export const appThemeFileSchema = z.object({
  version: z.literal(1),
  scope: z.literal("app"),
  id: z.string().min(1),
  name: z.string().min(1),
  tokens: appThemeTokensSchema,
});

export const diagramThemeFileSchema = z.object({
  version: z.literal(1),
  scope: z.literal("diagram"),
  id: z.string().min(1),
  name: z.string().min(1),
  tokens: diagramThemeTokensSchema,
});

export const themeFileSchema = z.union([appThemeFileSchema, diagramThemeFileSchema]);

export type AppThemeFile = z.infer<typeof appThemeFileSchema>;
export type DiagramThemeFile = z.infer<typeof diagramThemeFileSchema>;

export function appThemeFromFile(file: AppThemeFile): AppTheme {
  return { id: file.id, name: file.name, ...file.tokens };
}

export function diagramThemeFromFile(file: DiagramThemeFile): DiagramTheme {
  return {
    id: file.id,
    name: file.name,
    ...file.tokens,
    labelStroke: file.tokens.labelStroke ?? file.tokens.edge,
    labelResizeFill: file.tokens.labelResizeFill ?? file.tokens.selection,
    labelResizeSize: file.tokens.labelResizeSize ?? 16,
  };
}

export function appThemeToFile(theme: AppTheme): AppThemeFile {
  const { id, name, ...tokens } = theme;
  return { version: 1, scope: "app", id, name, tokens };
}

export function diagramThemeToFile(theme: DiagramTheme): DiagramThemeFile {
  const { id, name, ...tokens } = theme;
  return { version: 1, scope: "diagram", id, name, tokens };
}

export type ParsedThemeFile =
  | { scope: "app"; theme: AppTheme }
  | { scope: "diagram"; theme: DiagramTheme };

export function parseThemeFile(text: string): ParsedThemeFile {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid JSON.";
    throw new Error(`Theme file is not valid JSON: ${message}`);
  }

  const result = themeFileSchema.safeParse(raw);
  if (!result.success) {
    const issues = result.error.issues.map((issue) => {
      const path = issue.path.length ? `${issue.path.join(".")}: ` : "";
      return `${path}${issue.message}`;
    });
    throw new Error(`Invalid theme file:\n${issues.join("\n")}`);
  }

  if (result.data.scope === "app") {
    return { scope: "app", theme: appThemeFromFile(result.data) };
  }
  return { scope: "diagram", theme: diagramThemeFromFile(result.data) };
}

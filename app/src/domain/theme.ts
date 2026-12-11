import type { AppTheme, DiagramTheme } from "./types";
import { canvasTextureUrl } from "../lib/textures";
import {
  APP_THEMES,
  DEFAULT_APP_THEME_ID,
  DEFAULT_DIAGRAM_THEME_ID,
  DIAGRAM_THEMES,
  getAppTheme,
  getDiagramTheme,
  normalizeAppTheme,
  normalizeDiagramTheme,
  resolveAppThemeId,
} from "../themes/registry";

export {
  APP_THEMES,
  DIAGRAM_THEMES,
  DEFAULT_APP_THEME_ID,
  DEFAULT_DIAGRAM_THEME_ID,
  getAppTheme,
  getDiagramTheme,
  normalizeAppTheme,
  normalizeDiagramTheme,
  resolveAppThemeId,
};

export function cloneTheme<T extends { id: string; name: string }>(theme: T): T {
  return { ...theme };
}

/**
 * Selected nodes keep the legacy 2 px stroke whenever the selection colour
 * contrasts with the normal border. Monochrome uses the same colour for both,
 * so it keeps a slightly thicker outline as the selection cue.
 */
export function selectedNodeBorderWidth(
  theme: DiagramTheme,
  normalStroke: string,
  selected: boolean,
): number {
  if (!selected) return theme.nodeBorderWidth;
  return theme.selection.toLowerCase() === normalStroke.toLowerCase()
    ? theme.nodeBorderWidth + 1.2
    : theme.nodeBorderWidth;
}

export function appThemeToCssVars(theme: AppTheme): Record<string, string> {
  return {
    "--ui-background": theme.uiBackground,
    "--ui-background-top": theme.uiBackgroundTop,
    "--ui-background-bottom": theme.uiBackgroundBottom,
    "--ui-panel": theme.uiPanel,
    "--ui-panel-top": theme.uiPanelTop,
    "--ui-panel-bottom": theme.uiPanelBottom,
    "--ui-text": theme.uiText,
    "--ui-muted": theme.uiMuted,
    "--ui-border": theme.uiBorder,
    "--ui-accent": theme.uiAccent,
    "--ui-accent-text": theme.uiAccentText,
    "--ui-accent-line": theme.uiAccentLine,
    "--ui-danger": theme.uiDanger,
    "--ui-danger-text": theme.uiDangerText,
    "--ui-danger-hover": theme.uiDangerHover,
    "--ui-danger-border": theme.uiDangerBorder,
    "--ui-success": theme.uiSuccess,
    "--ui-minimap-background": theme.uiMinimapBackground,
    "--ui-minimap-border": theme.uiMinimapBorder,
    "--ui-minimap-border-width": `${theme.uiMinimapBorderWidth}px`,
    "--ui-minimap-radius": `${theme.uiMinimapRadius}px`,
    "--ui-minimap-shadow": theme.uiMinimapShadow,
    "--ui-minimap-node": theme.uiMinimapNode,
    "--ui-minimap-node-radius": `${theme.uiMinimapNodeRadius}px`,
    "--ui-minimap-mask": theme.uiMinimapMask,
    "--ui-minimap-viewport": theme.uiMinimapViewport,
    "--ui-minimap-viewport-width": `${theme.uiMinimapViewportWidth}px`,
    "--ui-radius": `${theme.uiRadius}px`,
    "--ui-border-width": `${theme.uiBorderWidth}px`,
    "--ui-accent-line-width": `${theme.uiAccentLineWidth}px`,
    "--ui-toolbar-height": `${theme.uiToolbarHeight}px`,
    "--ui-control-height": `${theme.uiControlHeight}px`,
    "--ui-space-xs": `${theme.uiSpaceXs}px`,
    "--ui-space-sm": `${theme.uiSpaceSm}px`,
    "--ui-space-md": `${theme.uiSpaceMd}px`,
    "--ui-font-size": `${theme.uiFontSize}px`,
    "--ui-font": theme.uiFontFamily,
    "--ui-panel-blur": `${theme.uiPanelBlur}px`,
  };
}

export function diagramThemeToCssVars(theme: DiagramTheme): Record<string, string> {
  return {
    "--erd-canvas": theme.canvas,
    "--erd-grid": theme.grid,
    "--erd-canvas-texture": canvasTextureUrl(theme) ?? "none",
    "--erd-entity-fill": theme.entityFill,
    "--erd-entity-fill-alt": theme.entityFillAlt,
    "--erd-entity-stroke": theme.entityStroke,
    "--erd-entity-text": theme.entityText,
    "--erd-relationship-fill": theme.relationshipFill,
    "--erd-relationship-fill-alt": theme.relationshipFillAlt,
    "--erd-relationship-stroke": theme.relationshipStroke,
    "--erd-attribute-fill": theme.attributeFill,
    "--erd-attribute-fill-alt": theme.attributeFillAlt,
    "--erd-attribute-stroke": theme.attributeStroke,
    "--erd-extension-fill": theme.extensionFill,
    "--erd-extension-fill-alt": theme.extensionFillAlt,
    "--erd-extension-stroke": theme.extensionStroke,
    "--erd-edge": theme.edge,
    "--erd-edge-selected": theme.edgeSelected,
    "--erd-label-fill": theme.labelFill,
    "--erd-label-stroke": theme.labelStroke,
    "--erd-label-text": theme.labelText,
    "--erd-label-resize-fill": theme.labelResizeFill,
    "--erd-label-resize-size": `${theme.labelResizeSize}px`,
    "--erd-label-scrollbar-width": `${theme.labelScrollbarWidth}px`,
    "--erd-label-scrollbar-thumb": theme.labelScrollbarThumb,
    "--erd-label-scrollbar-track": theme.labelScrollbarTrack,
    "--erd-selection": theme.selection,
    "--erd-selection-box": theme.selectionBoxStroke,
    "--erd-selection-box-width": `${theme.selectionBoxWidth}px`,
    "--erd-connection-halo": theme.connectionHalo,
    "--erd-accent-line": theme.accentLine,
    "--erd-node-radius": `${theme.nodeRadius}px`,
    "--erd-node-border-width": `${theme.nodeBorderWidth}px`,
    "--erd-connection-halo-width": `${theme.connectionHaloWidth}px`,
    "--erd-node-padding": `${theme.nodePadding}px`,
    "--erd-label-radius": `${theme.labelRadius}px`,
    "--erd-label-padding": `${theme.labelPadding}px`,
    "--erd-edge-width": `${theme.edgeWidth}px`,
    "--erd-edge-selected-width": `${theme.edgeSelectedWidth}px`,
    "--erd-cardinality-scale": `${theme.cardinalityScale}`,
    "--erd-font-size": `${theme.fontSize}px`,
    "--erd-font": theme.fontFamily,
    "--erd-font-weight": `${theme.fontWeight}`,
  };
}

export const DIAGRAM_COLOR_FIELDS: Array<{
  key: keyof DiagramTheme;
  label: string;
}> = [
  { key: "canvas", label: "Canvas" },
  { key: "grid", label: "Grid" },
  { key: "entityFill", label: "Entity fill" },
  { key: "entityFillAlt", label: "Entity gradient end" },
  { key: "entityStroke", label: "Entity stroke" },
  { key: "entityText", label: "Entity text" },
  { key: "relationshipFill", label: "Relationship fill" },
  { key: "relationshipFillAlt", label: "Relationship gradient end" },
  { key: "relationshipStroke", label: "Relationship stroke" },
  { key: "attributeFill", label: "Attribute fill" },
  { key: "attributeFillAlt", label: "Attribute gradient end" },
  { key: "attributeStroke", label: "Attribute stroke" },
  { key: "extensionFill", label: "Extension fill" },
  { key: "extensionFillAlt", label: "Extension gradient end" },
  { key: "extensionStroke", label: "Extension stroke" },
  { key: "edge", label: "Connection lines" },
  { key: "edgeSelected", label: "Selected lines" },
  { key: "labelFill", label: "Label fill" },
  { key: "labelStroke", label: "Label border" },
  { key: "labelText", label: "Label text" },
  { key: "labelResizeFill", label: "Label resize corner" },
  { key: "labelScrollbarThumb", label: "Label scrollbar thumb" },
  { key: "labelScrollbarTrack", label: "Label scrollbar track" },
  { key: "selection", label: "Selection outline" },
  { key: "selectionBoxStroke", label: "Selection box border" },
  { key: "connectionHalo", label: "Connection halo" },
  { key: "accentLine", label: "Accent line" },
];

export const DIAGRAM_TEXTURE_FIELDS: Array<{
  key: "canvasTexture" | "nodeTexture";
  label: string;
}> = [
  { key: "canvasTexture", label: "Canvas texture" },
  { key: "nodeTexture", label: "Node texture" },
];

export const DIAGRAM_TEXTURE_OPTIONS = [
  { value: "none", label: "None" },
  { value: "paper", label: "Paper" },
  { value: "grain", label: "Grain" },
] as const;

export const DIAGRAM_METRIC_FIELDS: Array<{
  key: keyof DiagramTheme;
  label: string;
  min: number;
  max: number;
  step?: number;
}> = [
  { key: "nodeRadius", label: "Node radius", min: 0, max: 2, step: 0.5 },
  { key: "nodeBorderWidth", label: "Node border", min: 0.5, max: 3, step: 0.5 },
  { key: "connectionHaloWidth", label: "Connection halo width", min: 1, max: 6, step: 0.5 },
  { key: "nodePadding", label: "Node padding", min: 2, max: 8, step: 1 },
  { key: "labelRadius", label: "Label radius", min: 0, max: 2, step: 0.5 },
  { key: "labelPadding", label: "Label padding", min: 2, max: 10, step: 1 },
  { key: "labelResizeSize", label: "Label resize size", min: 8, max: 28, step: 1 },
  { key: "labelScrollbarWidth", label: "Label scrollbar width", min: 4, max: 24, step: 1 },
  { key: "textureStrength", label: "Texture strength", min: 0, max: 0.3, step: 0.02 },
  { key: "edgeWidth", label: "Line width", min: 0.5, max: 3, step: 0.5 },
  { key: "edgeSelectedWidth", label: "Selected line width", min: 0.5, max: 4, step: 0.5 },
  { key: "selectionBoxWidth", label: "Selection box width", min: 1, max: 4, step: 0.5 },
  { key: "fontSize", label: "Font size", min: 10, max: 16, step: 1 },
  { key: "fontWeight", label: "Font weight", min: 400, max: 800, step: 100 },
];

export type EntityKind = "regular" | "weak" | "associative";

export type CardinalityMin = "" | "zero" | "one";
export type CardinalityMax = "" | "one" | "many";

export interface BaseNode {
  id: string;
  x: number;
  y: number;
}

export interface EntityNode extends BaseNode {
  kind: "entity";
  name: string;
  entityKind: EntityKind;
}

export interface RelationshipNode extends BaseNode {
  kind: "relationship";
  name: string;
  weak: boolean;
}

export interface AttributeFlags {
  unique: boolean;
  multivalued: boolean;
  optional: boolean;
  composite: boolean;
  derived: boolean;
}

export interface AttributeNode extends BaseNode {
  kind: "attribute";
  name: string;
  parentId: string | null;
  flags: AttributeFlags;
}

export type ExtensionKind = "undefined" | "specialize" | "union";
export type Participation = "partial" | "total";
export type ExtensionCardinality = "disjoint" | "overlap";

export interface ExtensionNode extends BaseNode {
  kind: "extension";
  parentId: string | null;
  extensionKind: ExtensionKind;
  participation: Participation;
  cardinality: ExtensionCardinality;
  childIds: string[];
}

export interface LabelNode extends BaseNode {
  kind: "label";
  text: string;
  width: number;
  height: number;
  wrapText: boolean;
}

export type DiagramNode =
  | EntityNode
  | RelationshipNode
  | AttributeNode
  | ExtensionNode
  | LabelNode;

export type NodeKind = DiagramNode["kind"];

export type ConnectionSide = "auto" | "e" | "s" | "w" | "n";

export interface Connection {
  id: string;
  relationshipId: string;
  entityId: string;
  min: CardinalityMin;
  max: CardinalityMax;
  role: string;
  exactMin: string;
  exactMax: string;
  sourceSide?: ConnectionSide;
  targetSide?: ConnectionSide;
}

export type ThemeMode = "light" | "dark";
export type AppTexture = "none" | "flow";

export type DiagramTexture = "none" | "paper" | "grain";

export interface AppTheme {
  id: string;
  name: string;
  revision: number;
  mode: ThemeMode;
  uiBackground: string;
  uiBackgroundTop: string;
  uiBackgroundBottom: string;
  uiPanel: string;
  uiPanelTop: string;
  uiPanelBottom: string;
  uiText: string;
  uiMuted: string;
  uiBorder: string;
  uiAccent: string;
  uiAccentText: string;
  uiAccentLine: string;
  uiDanger: string;
  uiDangerText: string;
  uiDangerHover: string;
  uiDangerBorder: string;
  uiSuccess: string;
  uiMinimapBackground: string;
  uiMinimapBorder: string;
  uiMinimapBorderWidth: number;
  uiMinimapRadius: number;
  uiMinimapShadow: string;
  uiMinimapNode: string;
  uiMinimapNodeRadius: number;
  uiMinimapMask: string;
  uiMinimapViewport: string;
  uiMinimapViewportWidth: number;
  uiRadius: number;
  uiBorderWidth: number;
  uiAccentLineWidth: number;
  uiToolbarHeight: number;
  uiControlHeight: number;
  uiSpaceXs: number;
  uiSpaceSm: number;
  uiSpaceMd: number;
  uiFontSize: number;
  uiFontFamily: string;
  uiPanelBlur: number;
  uiTexture: AppTexture;
}

export interface DiagramTheme {
  id: string;
  name: string;
  revision: number;
  canvas: string;
  grid: string;
  canvasTexture: DiagramTexture;
  nodeTexture: DiagramTexture;
  textureStrength: number;
  entityFill: string;
  entityFillAlt: string;
  entityStroke: string;
  entityText: string;
  relationshipFill: string;
  relationshipFillAlt: string;
  relationshipStroke: string;
  attributeFill: string;
  attributeFillAlt: string;
  attributeStroke: string;
  extensionFill: string;
  extensionFillAlt: string;
  extensionStroke: string;
  edge: string;
  edgeSelected: string;
  labelFill: string;
  labelStroke: string;
  labelText: string;
  labelResizeFill: string;
  labelResizeSize: number;
  labelScrollbarWidth: number;
  labelScrollbarThumb: string;
  labelScrollbarTrack: string;
  selection: string;
  selectionBoxStroke: string;
  selectionBoxWidth: number;
  connectionHalo: string;
  accentLine: string;
  nodeRadius: number;
  nodeBorderWidth: number;
  connectionHaloWidth: number;
  nodePadding: number;
  labelRadius: number;
  labelPadding: number;
  edgeWidth: number;
  edgeSelectedWidth: number;
  cardinalityScale: number;
  fontSize: number;
  fontFamily: string;
  fontWeight: number;
}

export interface DiagramMeta {
  title: string;
  description: string;
  theme: DiagramTheme;
}

export interface DiagramDocument {
  version: 1;
  meta: DiagramMeta;
  nodes: DiagramNode[];
  connections: Connection[];
}

export interface DiagramYamlFile {
  version: 1;
  meta: DiagramMeta;
  nodes: DiagramNode[];
  connections: Connection[];
}

export interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

export const DEFAULT_VIEWPORT: Viewport = { x: 0, y: 0, zoom: 1 };

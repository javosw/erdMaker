import {
  BaseEdge,
  EdgeLabelRenderer,
  getStraightPath,
  useInternalNode,
  type EdgeProps,
} from "@xyflow/react";
import type {
  CardinalityMax,
  CardinalityMin,
  ConnectionSide,
  ExtensionKind,
} from "../../domain/types";
import { boundaryPoint, getFlowNodeBox } from "../../lib/nodeGeometry";
import { useDiagramTheme } from "../../store/useDiagramTheme";

interface CardinalityGlyphProps {
  min: CardinalityMin;
  max: CardinalityMax;
  strokeWidth: number;
}

export function CardinalityGlyph({ min, max, strokeWidth }: CardinalityGlyphProps) {
  return (
    <svg width={60} height={40} viewBox="-30 -20 60 40" style={{ overflow: "visible" }}>
      <g stroke="var(--erd-edge)" strokeWidth={strokeWidth} strokeLinecap="round" fill="none">
        {min === "zero" && <circle cx={-24} cy={0} r={4} fill="var(--erd-canvas)" />}
        {min === "one" && <line x1={-18} y1={-10} x2={-18} y2={10} />}
        {max === "one" && <line x1={-8} y1={-10} x2={-8} y2={10} />}
        {max === "many" && (
          <>
            <line x1={0} y1={0} x2={-13} y2={-9} />
            <line x1={0} y1={0} x2={-13} y2={0} />
            <line x1={0} y1={0} x2={-13} y2={9} />
          </>
        )}
      </g>
    </svg>
  );
}

interface EerEdgeDataShape {
  kind: "relationship" | "attribute" | "extension-parent" | "extension-child";
  connection?: {
    id: string;
    min: CardinalityMin;
    max: CardinalityMax;
    role: string;
    exactMin: string;
    exactMax: string;
    sourceSide?: ConnectionSide;
    targetSide?: ConnectionSide;
  };
  label?: string;
  dashed?: boolean;
  participation?: "partial" | "total";
  extensionKind?: ExtensionKind;
  hideHalo?: boolean;
}

export function EerEdge({
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  data,
  selected,
}: EdgeProps) {
  const theme = useDiagramTheme();
  const edgeData = data as unknown as EerEdgeDataShape | undefined;
  const sourceNode = useInternalNode(source);
  const targetNode = useInternalNode(target);
  const sourceBox = getFlowNodeBox(sourceNode);
  const targetBox = getFlowNodeBox(targetNode);

  const sourcePoint =
    boundaryPoint(
      sourceBox,
      targetBox?.center ?? { x: targetX, y: targetY },
      edgeData?.connection?.sourceSide,
    ) ?? { x: sourceX, y: sourceY };
  const targetPoint =
    boundaryPoint(
      targetBox,
      sourceBox?.center ?? { x: sourceX, y: sourceY },
      edgeData?.connection?.targetSide,
    ) ?? { x: targetX, y: targetY };

  const [path, labelX, labelY] = getStraightPath({
    sourceX: sourcePoint.x,
    sourceY: sourcePoint.y,
    targetX: targetPoint.x,
    targetY: targetPoint.y,
  });

  const angle =
    (Math.atan2(targetPoint.y - sourcePoint.y, targetPoint.x - sourcePoint.x) * 180) /
    Math.PI;
  const isRelationship = edgeData?.kind === "relationship";
  const isTotalParent =
    edgeData?.kind === "extension-parent" && edgeData.participation === "total";
  const dashed = edgeData?.kind === "attribute" && edgeData.dashed;
  const hasExtensionSpline =
    (edgeData?.kind === "extension-child" &&
      edgeData.extensionKind === "specialize") ||
    (edgeData?.kind === "extension-parent" && edgeData.extensionKind === "union");

  const stroke = selected ? "var(--erd-edge-selected)" : "var(--erd-edge)";
  const strokeWidth = isTotalParent
    ? theme.edgeWidth * 3
    : selected
      ? theme.edgeSelectedWidth
      : theme.edgeWidth;
  const showEdgeHalo =
    (isRelationship || edgeData?.kind === "extension-child") && !edgeData?.hideHalo;

  return (
    <>
      {showEdgeHalo && (
        <path
          d={path}
          fill="none"
          stroke="var(--erd-connection-halo)"
          strokeWidth={theme.connectionHaloWidth * 2 + theme.edgeWidth}
          strokeLinecap="round"
          className="eer-edge-halo"
          pointerEvents="none"
        />
      )}
      <BaseEdge
        path={path}
        style={{
          stroke,
          strokeWidth,
          strokeDasharray: dashed ? "6 4" : undefined,
        }}
      />
      {isTotalParent && (
        <BaseEdge
          path={path}
          style={{
            stroke: "var(--erd-canvas)",
            strokeWidth: theme.edgeWidth,
          }}
        />
      )}
      {hasExtensionSpline && (
        <EdgeLabelRenderer>
          <div
            className="eer-extension-marker"
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px) rotate(${angle + 90}deg)`,
            }}
          >
            <svg width={36} height={16} viewBox="-18 -8 36 16" style={{ overflow: "visible" }}>
              <path
                d="M -14 -4 Q 0 5 14 -4"
                fill="none"
                stroke={stroke}
                strokeWidth={theme.edgeWidth}
                strokeLinecap="round"
              />
            </svg>
          </div>
        </EdgeLabelRenderer>
      )}
      {isRelationship && edgeData.connection && (
        <EdgeLabelRenderer>
          <div
            className="eer-cardinality"
            data-connection-id={edgeData.connection.id}
            style={{
              transform: `translate(-50%, -50%) translate(${targetPoint.x}px, ${targetPoint.y}px) rotate(${angle}deg) scale(var(--erd-cardinality-scale))`,
            }}
          >
            <CardinalityGlyph
              min={edgeData.connection.min}
              max={edgeData.connection.max}
              strokeWidth={theme.edgeWidth}
            />
          </div>
        </EdgeLabelRenderer>
      )}
      {isRelationship && edgeData.label && (
        <EdgeLabelRenderer>
          <div
            className="eer-edge-label"
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            }}
          >
            {edgeData.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

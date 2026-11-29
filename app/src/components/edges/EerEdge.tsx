import { BaseEdge, EdgeLabelRenderer, getStraightPath, type EdgeProps } from "@xyflow/react";
import type { CardinalityMax, CardinalityMin } from "../../domain/types";
import { useDiagramTheme } from "../../store/useDiagramTheme";

interface CardinalityGlyphProps {
  min: CardinalityMin;
  max: CardinalityMax;
  strokeWidth: number;
}

function CardinalityGlyph({ min, max, strokeWidth }: CardinalityGlyphProps) {
  return (
    <svg width={60} height={40} viewBox="-30 -20 60 40" style={{ overflow: "visible" }}>
      <g stroke="var(--erd-edge)" strokeWidth={strokeWidth} strokeLinecap="round" fill="none">
        {min === "zero" && <circle cx={-24} cy={0} r={4} fill="var(--erd-canvas)" />}
        {(min === "one" || min === "zero") && <line x1={-18} y1={-10} x2={-18} y2={10} />}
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
    min: CardinalityMin;
    max: CardinalityMax;
    role: string;
    exactMin: string;
    exactMax: string;
  };
  label?: string;
  dashed?: boolean;
  participation?: "partial" | "total";
  extensionKind?: "specialize" | "union";
}

export function EerEdge({
  sourceX,
  sourceY,
  targetX,
  targetY,
  data,
  selected,
}: EdgeProps) {
  const theme = useDiagramTheme();
  const edgeData = data as unknown as EerEdgeDataShape | undefined;
  const [path, labelX, labelY] = getStraightPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
  });

  const angle = (Math.atan2(targetY - sourceY, targetX - sourceX) * 180) / Math.PI;
  const isRelationship = edgeData?.kind === "relationship";
  const isTotalParent =
    edgeData?.kind === "extension-parent" && edgeData.participation === "total";
  const dashed = edgeData?.kind === "attribute" && edgeData.dashed;

  const stroke = selected ? "var(--erd-edge-selected)" : "var(--erd-edge)";
  const strokeWidth = isTotalParent
    ? theme.edgeWidth * 3
    : selected
      ? theme.edgeSelectedWidth
      : theme.edgeWidth;

  return (
    <>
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
      {isRelationship && edgeData.connection && (
        <EdgeLabelRenderer>
          <div
            className="eer-cardinality"
            style={{
              transform: `translate(-50%, -50%) translate(${targetX}px, ${targetY}px) rotate(${angle}deg) scale(var(--erd-cardinality-scale))`,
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

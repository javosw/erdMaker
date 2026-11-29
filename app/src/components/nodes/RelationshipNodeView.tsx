import type { NodeProps } from "@xyflow/react";
import type { RelationshipNode } from "../../domain/types";
import { NODE_SIZE } from "../../lib/flowMapping";
import { useDiagramTheme } from "../../store/useDiagramTheme";
import { RelationshipHandles } from "../Handles";

export function RelationshipNodeView({ data, selected }: NodeProps) {
  const node = (data as unknown as { node: RelationshipNode }).node;
  const theme = useDiagramTheme();
  const { width, height } = NODE_SIZE.relationship;
  const stroke = selected ? "var(--erd-selection)" : theme.relationshipStroke;
  const gradientId = `relationship-gradient-${node.id}`;
  const points = `${width / 2},2 ${width - 2},${height / 2} ${width / 2},${height - 2} 2,${height / 2}`;
  const innerPoints = `${width / 2},10 ${width - 12},${height / 2} ${width / 2},${height - 10} 12,${height / 2}`;

  return (
    <div className="eer-node eer-relationship" style={{ width, height }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.relationshipFill} />
            <stop offset="100%" stopColor={theme.relationshipFillAlt} />
          </linearGradient>
        </defs>
        <polygon
          points={points}
          fill={`url(#${gradientId})`}
          stroke={stroke}
          strokeWidth={theme.nodeBorderWidth}
          strokeLinejoin="round"
        />
        {node.weak && (
          <polygon
            points={innerPoints}
            fill="none"
            stroke={stroke}
            strokeWidth={Math.max(1, theme.nodeBorderWidth - 0.5)}
            strokeLinejoin="round"
          />
        )}
        <line
          x1={width / 2}
          y1={8}
          x2={width / 2}
          y2={height - 8}
          stroke={theme.accentLine}
          strokeWidth={1}
          opacity={0.6}
        />
      </svg>
      <div className="eer-node-title" style={{ color: theme.relationshipStroke }}>
        {node.name}
      </div>
      <RelationshipHandles />
    </div>
  );
}

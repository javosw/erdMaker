import type { NodeProps } from "@xyflow/react";
import type { EntityNode } from "../../domain/types";
import { NODE_SIZE } from "../../lib/flowMapping";
import { useDiagramTheme } from "../../store/useDiagramTheme";
import { EntityTargetHandles } from "../Handles";

export function EntityNodeView({ data, selected }: NodeProps) {
  const node = (data as unknown as { node: EntityNode }).node;
  const theme = useDiagramTheme();
  const { width, height } = NODE_SIZE.entity;
  const stroke = selected ? "var(--erd-selection)" : theme.entityStroke;
  const isAssociative = node.entityKind === "associative";
  const isWeak = node.entityKind === "weak";
  const gradientId = `entity-gradient-${node.id}`;

  return (
    <div className="eer-node eer-entity" style={{ width, height }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.entityFill} />
            <stop offset="100%" stopColor={theme.entityFillAlt} />
          </linearGradient>
        </defs>
        {isAssociative ? (
          <polygon
            points={`${width / 2},2 ${width - 2},${height / 2} ${width / 2},${height - 2} 2,${height / 2}`}
            fill={`url(#${gradientId})`}
            stroke={stroke}
            strokeWidth={theme.nodeBorderWidth}
            strokeLinejoin="round"
          />
        ) : (
          <>
            <rect
              x={1}
              y={1}
              width={width - 2}
              height={height - 2}
              rx={theme.nodeRadius}
              fill={`url(#${gradientId})`}
              stroke={stroke}
              strokeWidth={theme.nodeBorderWidth}
            />
            {isWeak && (
              <rect
                x={7}
                y={7}
                width={width - 14}
                height={height - 14}
                rx={theme.nodeRadius}
                fill="none"
                stroke={stroke}
                strokeWidth={Math.max(1, theme.nodeBorderWidth - 0.5)}
              />
            )}
            <line
              x1={10}
              y1={4}
              x2={width - 10}
              y2={4}
              stroke={theme.accentLine}
              strokeWidth={1}
              opacity={0.75}
            />
          </>
        )}
      </svg>
      <div className="eer-node-title" style={{ color: theme.entityText }}>
        {node.name}
      </div>
      <EntityTargetHandles />
    </div>
  );
}

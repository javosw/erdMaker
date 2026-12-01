import { memo } from "react";
import type { NodeProps } from "@xyflow/react";
import type { EntityNode } from "../../domain/types";
import { NODE_SIZE } from "../../lib/flowMapping";
import { selectedNodeBorderWidth } from "../../domain/theme";
import { useDiagramTheme } from "../../store/useDiagramTheme";
import { useUiStore } from "../../store/useUiStore";
import { NodeHaloHandle, NodeHaloVisual } from "../NodeHalo";
import { NodeTexturePattern } from "./NodeTexture";

export const EntityNodeView = memo(function EntityNodeView({ data, selected }: NodeProps) {
  const node = (data as unknown as { node: EntityNode }).node;
  const theme = useDiagramTheme();
  const recentlyAdded = useUiStore((state) => state.recentNodeId === node.id);
  const { width, height } = NODE_SIZE.entity;
  const stroke = selected ? "var(--erd-selection)" : theme.entityStroke;
  const borderWidth = selectedNodeBorderWidth(theme, theme.entityStroke, selected);
  const isAssociative = node.entityKind === "associative";
  const isWeak = node.entityKind === "weak";
  const gradientId = `entity-gradient-${node.id}`;
  const textureId = `entity-texture-${node.id}`;

  return (
    <div className={`eer-node eer-entity${recentlyAdded ? " is-just-added" : ""}`} style={{ width, height }}>
      <NodeHaloVisual node={node} width={width} height={height} />
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.entityFill} />
            <stop offset="100%" stopColor={theme.entityFillAlt} />
          </linearGradient>
          <NodeTexturePattern
            id={textureId}
            kind={theme.nodeTexture}
            color={theme.entityStroke}
            opacity={theme.textureStrength}
          />
        </defs>
        <rect
          x={1}
          y={1}
          width={width - 2}
          height={height - 2}
          rx={theme.nodeRadius}
          fill={`url(#${gradientId})`}
          stroke={stroke}
          strokeWidth={borderWidth}
        />
        {theme.nodeTexture !== "none" && (
          <rect
            x={1}
            y={1}
            width={width - 2}
            height={height - 2}
            rx={theme.nodeRadius}
            fill={`url(#${textureId})`}
            stroke="none"
          />
        )}
        {isAssociative && (
          <polygon
            points={`${width / 2},1 ${width - 1},${height / 2} ${width / 2},${height - 1} 1,${height / 2}`}
            fill="none"
            stroke={stroke}
            strokeWidth={theme.nodeBorderWidth}
            strokeLinejoin="miter"
            strokeMiterlimit={10}
          />
        )}
        {isWeak && (
          <rect
            x={7}
            y={7}
            width={width - 14}
            height={height - 14}
            rx={theme.nodeRadius}
            fill="none"
            stroke={stroke}
            strokeWidth={theme.nodeBorderWidth}
          />
        )}
      </svg>
      <div className="eer-node-title" style={{ color: theme.entityText }}>
        {node.name}
      </div>
      <NodeHaloHandle node={node} width={width} height={height} />
    </div>
  );
});

import { memo } from "react";
import type { NodeProps } from "@xyflow/react";
import type { RelationshipNode } from "../../domain/types";
import { NODE_SIZE } from "../../lib/flowMapping";
import { selectedNodeBorderWidth } from "../../domain/theme";
import { useDiagramTheme } from "../../store/useDiagramTheme";
import { useUiStore } from "../../store/useUiStore";
import { NodeHaloHandle, NodeHaloVisual } from "../NodeHalo";
import { NodeTexturePattern } from "./NodeTexture";

export const RelationshipNodeView = memo(function RelationshipNodeView({ data, selected }: NodeProps) {
  const node = (data as unknown as { node: RelationshipNode }).node;
  const theme = useDiagramTheme();
  const recentlyAdded = useUiStore((state) => state.recentNodeId === node.id);
  const { width, height } = NODE_SIZE.relationship;
  const stroke = selected ? "var(--erd-selection)" : theme.relationshipStroke;
  const borderWidth = selectedNodeBorderWidth(theme, theme.relationshipStroke, selected);
  const gradientId = `relationship-gradient-${node.id}`;
  const textureId = `relationship-texture-${node.id}`;
  const points = `${width / 2},2 ${width - 2},${height / 2} ${width / 2},${height - 2} 2,${height / 2}`;
  const innerPoints = `${width / 2},10 ${width - 12},${height / 2} ${width / 2},${height - 10} 12,${height / 2}`;

  return (
    <div className={`eer-node eer-relationship${recentlyAdded ? " is-just-added" : ""}`} style={{ width, height }}>
      <NodeHaloVisual node={node} width={width} height={height} />
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.relationshipFill} />
            <stop offset="100%" stopColor={theme.relationshipFillAlt} />
          </linearGradient>
          <NodeTexturePattern
            id={textureId}
            kind={theme.nodeTexture}
            color={theme.relationshipStroke}
            opacity={theme.textureStrength}
          />
        </defs>
        <polygon
          points={points}
          fill={`url(#${gradientId})`}
          stroke={stroke}
          strokeWidth={borderWidth}
          strokeLinejoin="miter"
          strokeMiterlimit={10}
        />
        {theme.nodeTexture !== "none" && (
          <polygon
            points={points}
            fill={`url(#${textureId})`}
            stroke="none"
            strokeLinejoin="miter"
            strokeMiterlimit={10}
          />
        )}
        {node.weak && (
          <polygon
            points={innerPoints}
            fill="none"
            stroke={stroke}
            strokeWidth={theme.nodeBorderWidth}
            strokeLinejoin="miter"
            strokeMiterlimit={10}
          />
        )}
      </svg>
      <div className="eer-node-title" style={{ color: theme.relationshipStroke }}>
        {node.name}
      </div>
      <NodeHaloHandle node={node} width={width} height={height} />
    </div>
  );
});

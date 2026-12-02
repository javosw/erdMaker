import { memo } from "react";
import type { NodeProps } from "@xyflow/react";
import type { AttributeNode } from "../../domain/types";
import { NODE_SIZE } from "../../lib/flowMapping";
import { selectedNodeBorderWidth } from "../../domain/theme";
import { useDiagramTheme } from "../../store/useDiagramTheme";
import { useUiStore } from "../../store/useUiStore";
import { NodeHaloHandle, NodeHaloVisual } from "../NodeHalo";
import { NodeTexturePattern } from "./NodeTexture";

export const AttributeNodeView = memo(function AttributeNodeView({ data, selected }: NodeProps) {
  const { node, parentWeak } = data as unknown as {
    node: AttributeNode;
    parentWeak?: boolean;
  };
  const theme = useDiagramTheme();
  const recentlyAdded = useUiStore((state) => state.recentNodeId === node.id);
  const { width, height } = NODE_SIZE.attribute;
  const stroke = selected ? "var(--erd-selection)" : theme.attributeStroke;
  const borderWidth = selectedNodeBorderWidth(theme, theme.attributeStroke, selected);
  const label = node.flags.composite ? `(${node.name})` : node.name;
  const isPartialKey = Boolean(node.flags.unique && parentWeak);
  const gradientId = `attribute-gradient-${node.id}`;
  const textureId = `attribute-texture-${node.id}`;

  return (
    <div className={`eer-node eer-attribute${recentlyAdded ? " is-just-added" : ""}`} style={{ width, height }}>
      {selected && <NodeHaloVisual node={node} width={width} height={height} selectionOnly />}
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.attributeFill} />
            <stop offset="100%" stopColor={theme.attributeFillAlt} />
          </linearGradient>
          <NodeTexturePattern
            id={textureId}
            kind={theme.nodeTexture}
            color={theme.attributeStroke}
            opacity={theme.textureStrength}
          />
        </defs>
        <ellipse
          cx={width / 2}
          cy={height / 2}
          rx={width / 2 - 2}
          ry={height / 2 - 2}
          fill={`url(#${gradientId})`}
          stroke={stroke}
          strokeWidth={borderWidth}
          strokeDasharray={node.flags.derived ? "8 4" : undefined}
        />
        {theme.nodeTexture !== "none" && (
          <ellipse
            cx={width / 2}
            cy={height / 2}
            rx={width / 2 - 2}
            ry={height / 2 - 2}
            fill={`url(#${textureId})`}
            stroke="none"
          />
        )}
        {node.flags.multivalued && (
          <ellipse
            cx={width / 2}
            cy={height / 2}
            rx={width / 2 - 10}
            ry={height / 2 - 9}
            fill="none"
            stroke={stroke}
            strokeWidth={theme.nodeBorderWidth}
            strokeDasharray={node.flags.derived ? "8 4" : undefined}
          />
        )}
      </svg>
      <div
        className={`eer-node-title${isPartialKey ? " is-partial-key" : ""}`}
        style={{
          color: theme.attributeStroke,
          textDecoration: node.flags.unique ? "underline" : undefined,
          textDecorationStyle: isPartialKey ? "dashed" : undefined,
        }}
      >
        {label}
      </div>
      <NodeHaloHandle node={node} width={width} height={height} />
    </div>
  );
});

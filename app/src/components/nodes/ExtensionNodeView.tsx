import { memo } from "react";
import type { NodeProps } from "@xyflow/react";
import type { ExtensionNode } from "../../domain/types";
import { NODE_SIZE } from "../../lib/flowMapping";
import { selectedNodeBorderWidth } from "../../domain/theme";
import { useDiagramTheme } from "../../store/useDiagramTheme";
import { useUiStore } from "../../store/useUiStore";
import { NodeHaloHandle, NodeHaloVisual } from "../NodeHalo";
import { NodeTexturePattern } from "./NodeTexture";

export const ExtensionNodeView = memo(function ExtensionNodeView({ data, selected }: NodeProps) {
  const node = (data as unknown as { node: ExtensionNode }).node;
  const theme = useDiagramTheme();
  const recentlyAdded = useUiStore((state) => state.recentNodeId === node.id);
  const { width, height } = NODE_SIZE.extension;
  const stroke = selected ? "var(--erd-selection)" : theme.extensionStroke;
  const borderWidth = selectedNodeBorderWidth(theme, theme.extensionStroke, selected);
  const gradientId = `extension-gradient-${node.id}`;
  const textureId = `extension-texture-${node.id}`;
  const text =
    node.extensionKind === "union"
      ? "U"
      : node.extensionKind === "specialize"
        ? node.cardinality === "disjoint"
          ? "d"
          : "o"
        : "";

  return (
    <div className={`eer-node eer-extension${recentlyAdded ? " is-just-added" : ""}`} style={{ width, height }}>
      <NodeHaloVisual node={node} width={width} height={height} />
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.extensionFill} />
            <stop offset="100%" stopColor={theme.extensionFillAlt} />
          </linearGradient>
          <NodeTexturePattern
            id={textureId}
            kind={theme.nodeTexture}
            color={theme.extensionStroke}
            opacity={theme.textureStrength}
          />
        </defs>
        <circle
          cx={width / 2}
          cy={height / 2}
          r={width / 2 - 2}
          fill={`url(#${gradientId})`}
          stroke={stroke}
          strokeWidth={borderWidth}
        />
        {theme.nodeTexture !== "none" && (
          <circle
            cx={width / 2}
            cy={height / 2}
            r={width / 2 - 2}
            fill={`url(#${textureId})`}
            stroke="none"
          />
        )}
      </svg>
      <div
        className="eer-node-title eer-extension-title"
        style={{ color: theme.extensionStroke }}
      >
        {text}
      </div>
      <NodeHaloHandle node={node} width={width} height={height} />
    </div>
  );
});

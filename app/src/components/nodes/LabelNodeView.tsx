import { NodeResizer, type NodeProps } from "@xyflow/react";
import type { LabelNode } from "../../domain/types";
import { useDiagramStore } from "../../store/useDiagramStore";
import { useDiagramTheme } from "../../store/useDiagramTheme";

export function LabelNodeView({ data, selected }: NodeProps) {
  const node = (data as unknown as { node: LabelNode }).node;
  const theme = useDiagramTheme();
  const updateNode = useDiagramStore((state) => state.updateNode);

  return (
    <div
      className="eer-node eer-label"
      style={{
        width: node.width,
        height: node.height,
        borderRadius: theme.labelRadius,
        padding: theme.labelPadding,
        borderColor: selected ? "var(--erd-selection)" : "transparent",
        color: theme.labelText,
      }}
    >
      <NodeResizer
        isVisible={selected}
        minWidth={80}
        minHeight={36}
        maxWidth={600}
        maxHeight={400}
        color="var(--erd-selection)"
        onResizeEnd={(_event, params) =>
          updateNode(node.id, {
            x: params.x,
            y: params.y,
            width: params.width,
            height: params.height,
          })
        }
      />
      <div className="eer-label-text">{node.text}</div>
    </div>
  );
}

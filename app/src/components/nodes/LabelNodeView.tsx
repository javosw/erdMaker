import { memo, useEffect, useRef } from "react";
import {
  NodeResizeControl,
  ResizeControlVariant,
  type NodeProps,
} from "@xyflow/react";
import type { LabelNode } from "../../domain/types";
import { selectedNodeBorderWidth } from "../../domain/theme";
import { useDiagramStore } from "../../store/useDiagramStore";
import { useDiagramTheme } from "../../store/useDiagramTheme";
import { useUiStore } from "../../store/useUiStore";
import { textureDataUrl } from "../../lib/textures";

export const LabelNodeView = memo(function LabelNodeView({ data, selected }: NodeProps) {
  const node = (data as unknown as { node: LabelNode }).node;
  const theme = useDiagramTheme();
  const recentlyAdded = useUiStore((state) => state.recentNodeId === node.id);
  const beginTransaction = useDiagramStore((state) => state.beginTransaction);
  const updateNodeTransient = useDiagramStore((state) => state.updateNodeTransient);
  const endTransaction = useDiagramStore((state) => state.endTransaction);
  const textRef = useRef<HTMLDivElement>(null);
  const texture = textureDataUrl(
    theme.nodeTexture,
    theme.labelStroke,
    theme.textureStrength * 0.8,
  );
  const borderWidth = selectedNodeBorderWidth(theme, theme.labelStroke, selected);

  // React Flow pans/zooms on wheel. When the label content overflows, the
  // wheel belongs to the label scroll area instead of the canvas.
  useEffect(() => {
    const element = textRef.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      const canScrollY = element.scrollHeight > element.clientHeight + 1;
      const canScrollX = element.scrollWidth > element.clientWidth + 1;
      if (!canScrollY && !canScrollX) return;
      event.stopPropagation();
      if (!canScrollY && canScrollX) {
        event.preventDefault();
        element.scrollLeft +=
          Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      }
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, []);

  return (
    <div
      className={`eer-node eer-label${recentlyAdded ? " is-just-added" : ""}`}
      style={{
        width: node.width,
        height: node.height,
        borderRadius: theme.labelRadius,
        padding: theme.labelPadding,
        borderWidth: `${borderWidth}px`,
        borderColor: selected
          ? "var(--erd-selection)"
          : "var(--erd-label-stroke, var(--erd-edge, #1f2430))",
        backgroundImage: texture,
        backgroundRepeat: texture ? "repeat" : undefined,
        color: theme.labelText,
      }}
    >
      {selected && (
        <NodeResizeControl
          nodeId={node.id}
          position="bottom-right"
          variant={ResizeControlVariant.Handle}
          className="eer-label-resize-control"
          // React Flow defaults to counter-scaling handles so they stay the
          // same screen size at every zoom level. The label wedge belongs to
          // the label surface instead, so it must shrink with the node.
          autoScale={false}
          minWidth={80}
          minHeight={36}
          maxWidth={600}
          maxHeight={400}
          onResizeStart={beginTransaction}
          onResizeEnd={(_event, params) => {
            const current = useDiagramStore
              .getState()
              .document.nodes.find((item) => item.id === node.id);
            if (
              current?.kind === "label" &&
              (current.x !== params.x ||
                current.y !== params.y ||
                current.width !== params.width ||
                current.height !== params.height)
            ) {
              updateNodeTransient(node.id, {
                x: params.x,
                y: params.y,
                width: params.width,
                height: params.height,
              });
            }
            endTransaction();
          }}
        >
          <svg
            className="eer-label-resize-wedge"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M100 0 L100 100 L0 100 Z" />
          </svg>
        </NodeResizeControl>
      )}
      <div
        ref={textRef}
        className={`eer-label-text${node.wrapText !== false ? " is-wrapped" : " is-nowrap"}`}
      >
        {node.text}
      </div>
    </div>
  );
});

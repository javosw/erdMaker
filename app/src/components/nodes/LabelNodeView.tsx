import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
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
import { NodeHaloVisual } from "../NodeHalo";

interface LabelScrollState {
  vertical: boolean;
  horizontal: boolean;
  scrollTop: number;
  scrollLeft: number;
  scrollHeight: number;
  clientHeight: number;
  scrollWidth: number;
  clientWidth: number;
}

const EMPTY_SCROLL_STATE: LabelScrollState = {
  vertical: false,
  horizontal: false,
  scrollTop: 0,
  scrollLeft: 0,
  scrollHeight: 0,
  clientHeight: 0,
  scrollWidth: 0,
  clientWidth: 0,
};

// The label is much wider than it is tall. Match the horizontal wheel's
// visual pace instead of moving the short vertical viewport at the same
// pixel-per-notch speed.
const LABEL_VERTICAL_WHEEL_RATIO = 0.25;

interface ThumbDragState {
  axis: "x" | "y";
  start: number;
  scrollStart: number;
  track: number;
  thumb: number;
  content: number;
  client: number;
}

export const LabelNodeView = memo(function LabelNodeView({ data, selected }: NodeProps) {
  const node = (data as unknown as { node: LabelNode }).node;
  const theme = useDiagramTheme();
  const recentlyAdded = useUiStore((state) => state.recentNodeId === node.id);
  const beginTransaction = useDiagramStore((state) => state.beginTransaction);
  const updateNodeTransient = useDiagramStore((state) => state.updateNodeTransient);
  const endTransaction = useDiagramStore((state) => state.endTransaction);
  const textRef = useRef<HTMLDivElement>(null);
  const verticalRailRef = useRef<HTMLDivElement>(null);
  const horizontalRailRef = useRef<HTMLDivElement>(null);
  const thumbDrag = useRef<ThumbDragState | null>(null);
  const [scrollState, setScrollState] = useState<LabelScrollState>(EMPTY_SCROLL_STATE);
  const texture = textureDataUrl(
    theme.nodeTexture,
    theme.labelStroke,
    theme.textureStrength * 0.8,
  );
  const borderWidth = selectedNodeBorderWidth(theme, theme.labelStroke, selected);

  const measureScroll = useCallback(() => {
    const element = textRef.current;
    if (!element) return;
    const next: LabelScrollState = {
      vertical: element.scrollHeight > element.clientHeight + 1,
      horizontal: element.scrollWidth > element.clientWidth + 1,
      scrollTop: element.scrollTop,
      scrollLeft: element.scrollLeft,
      scrollHeight: element.scrollHeight,
      clientHeight: element.clientHeight,
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    };
    setScrollState((previous) => {
      if (
        previous.vertical === next.vertical &&
        previous.horizontal === next.horizontal &&
        previous.scrollTop === next.scrollTop &&
        previous.scrollLeft === next.scrollLeft &&
        previous.scrollHeight === next.scrollHeight &&
        previous.clientHeight === next.clientHeight &&
        previous.scrollWidth === next.scrollWidth &&
        previous.clientWidth === next.clientWidth
      ) {
        return previous;
      }
      return next;
    });
  }, []);

  useLayoutEffect(() => {
    measureScroll();
  }, [
    measureScroll,
    node.height,
    node.text,
    node.width,
    node.wrapText,
    theme.fontFamily,
    theme.fontSize,
    theme.fontWeight,
    theme.labelPadding,
  ]);

  useEffect(() => {
    const element = textRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() => measureScroll());
    observer.observe(element);
    return () => observer.disconnect();
  }, [measureScroll]);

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
      const horizontalIntent =
        Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.shiftKey;
      if (horizontalIntent && canScrollX) {
        event.preventDefault();
        element.scrollLeft += event.deltaX || event.deltaY;
      } else if (canScrollY) {
        event.preventDefault();
        element.scrollTop += event.deltaY * LABEL_VERTICAL_WHEEL_RATIO;
      } else if (canScrollX) {
        event.preventDefault();
        element.scrollLeft +=
          Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      }
      measureScroll();
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, []);

  // React Flow stops wheel events before they reach React's delegated handler.
  // Attach the rail listeners natively so the bars scroll the label first.
  useEffect(() => {
    const scrollRail = (element: HTMLDivElement | null, axis: "x" | "y") => {
      if (!element) return undefined;
      const onWheel = (event: WheelEvent) => {
        const text = textRef.current;
        if (!text) return;
        const canScrollY = text.scrollHeight > text.clientHeight + 1;
        const canScrollX = text.scrollWidth > text.clientWidth + 1;
        if (!canScrollY && !canScrollX) return;
        event.stopPropagation();
        if (axis === "x" && canScrollX) {
          event.preventDefault();
          text.scrollLeft +=
            Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
        } else if (axis === "y" && canScrollY) {
          event.preventDefault();
          text.scrollTop += event.deltaY * LABEL_VERTICAL_WHEEL_RATIO;
        }
        measureScroll();
      };
      element.addEventListener("wheel", onWheel, { passive: false });
      return () => element.removeEventListener("wheel", onWheel);
    };
    const cleanupVertical = scrollRail(verticalRailRef.current, "y");
    const cleanupHorizontal = scrollRail(horizontalRailRef.current, "x");
    return () => {
      cleanupVertical?.();
      cleanupHorizontal?.();
    };
  }, [measureScroll, scrollState.horizontal, scrollState.vertical]);

  const verticalThumbHeight = scrollState.vertical
    ? Math.min(
        scrollState.clientHeight,
        Math.max(
          20,
          (scrollState.clientHeight / Math.max(1, scrollState.scrollHeight)) *
            scrollState.clientHeight,
        ),
      )
    : 0;
  const verticalThumbTop =
    scrollState.vertical && scrollState.scrollHeight > scrollState.clientHeight
      ? (scrollState.scrollTop /
          (scrollState.scrollHeight - scrollState.clientHeight)) *
        Math.max(0, scrollState.clientHeight - verticalThumbHeight)
      : 0;
  const horizontalThumbWidth = scrollState.horizontal
    ? Math.min(
        scrollState.clientWidth,
        Math.max(
          20,
          (scrollState.clientWidth / Math.max(1, scrollState.scrollWidth)) *
            scrollState.clientWidth,
        ),
      )
    : 0;
  const horizontalThumbLeft =
    scrollState.horizontal && scrollState.scrollWidth > scrollState.clientWidth
      ? (scrollState.scrollLeft /
          (scrollState.scrollWidth - scrollState.clientWidth)) *
        Math.max(0, scrollState.clientWidth - horizontalThumbWidth)
      : 0;

  const startThumbDrag = (
    axis: "x" | "y",
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const element = textRef.current;
    if (!element) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    const isVertical = axis === "y";
    thumbDrag.current = {
      axis,
      start: isVertical ? event.clientY : event.clientX,
      scrollStart: isVertical ? element.scrollTop : element.scrollLeft,
      track: isVertical ? element.clientHeight : element.clientWidth,
      thumb: isVertical ? verticalThumbHeight : horizontalThumbWidth,
      content: isVertical ? element.scrollHeight : element.scrollWidth,
      client: isVertical ? element.clientHeight : element.clientWidth,
    };
  };

  const moveThumb = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = thumbDrag.current;
    const element = textRef.current;
    if (!drag || !element) return;
    const delta =
      (drag.axis === "y" ? event.clientY : event.clientX) - drag.start;
    const maxThumb = drag.track - drag.thumb;
    const maxScroll = drag.content - drag.client;
    if (maxThumb <= 0 || maxScroll <= 0) return;
    const next = drag.scrollStart + (delta / maxThumb) * maxScroll;
    if (drag.axis === "y") element.scrollTop = next;
    else element.scrollLeft = next;
    measureScroll();
  };

  const endThumbDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    thumbDrag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  return (
    <div
      className={`eer-node eer-label${recentlyAdded ? " is-just-added" : ""}`}
      style={{ width: node.width, height: node.height }}
    >
      {selected && <NodeHaloVisual node={node} width={node.width} height={node.height} selectionOnly />}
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
        className="eer-label-surface"
        style={{
          borderRadius: theme.labelRadius,
          borderWidth: `${borderWidth}px`,
          borderColor: selected
            ? "var(--erd-selection)"
            : "var(--erd-label-stroke, var(--erd-edge, #1f2430))",
          backgroundImage: texture,
          backgroundRepeat: texture ? "repeat" : undefined,
          color: theme.labelText,
        }}
      >
        <div
          className={`eer-label-layout${scrollState.vertical ? " has-v" : ""}${
            scrollState.horizontal ? " has-h" : ""
          }`}
        >
          <div
            ref={textRef}
            className={`eer-label-text${node.wrapText !== false ? " is-wrapped" : " is-nowrap"}`}
            onScroll={measureScroll}
          >
            {node.text}
          </div>
          {scrollState.vertical && (
            <div
              ref={verticalRailRef}
              className="eer-label-scrollbar is-vertical nodrag"
              aria-hidden="true"
            >
              <div
                className="eer-label-scrollbar-thumb"
                style={{
                  height: verticalThumbHeight,
                  transform: `translateY(${verticalThumbTop}px)`,
                }}
                onPointerDown={(event) => startThumbDrag("y", event)}
                onPointerMove={moveThumb}
                onPointerUp={endThumbDrag}
                onPointerCancel={endThumbDrag}
              />
            </div>
          )}
          {scrollState.horizontal && (
            <div
              ref={horizontalRailRef}
              className="eer-label-scrollbar is-horizontal nodrag"
              aria-hidden="true"
            >
              <div
                className="eer-label-scrollbar-thumb"
                style={{
                  width: horizontalThumbWidth,
                  transform: `translateX(${horizontalThumbLeft}px)`,
                }}
                onPointerDown={(event) => startThumbDrag("x", event)}
                onPointerMove={moveThumb}
                onPointerUp={endThumbDrag}
                onPointerCancel={endThumbDrag}
              />
            </div>
          )}
          {scrollState.vertical && scrollState.horizontal && (
            <div className="eer-label-scrollbar-corner" aria-hidden="true" />
          )}
        </div>
      </div>
    </div>
  );
});

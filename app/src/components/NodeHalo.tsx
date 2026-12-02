import { Handle, Position, useConnection } from "@xyflow/react";
import type { CSSProperties } from "react";
import type { DiagramNode } from "../domain/types";
import { canConnectNodes } from "../domain/connections";
import { useDiagramTheme } from "../store/useDiagramTheme";
import type { NodeShape } from "../lib/nodeGeometry";

interface ShapePathProps {
  shape: NodeShape;
  width: number;
  height: number;
  radius: number;
  offset?: number;
  className?: string;
  stroke: string;
  strokeWidth: number;
  strokeLinejoin?: "round" | "miter" | "bevel";
  strokeMiterlimit?: number;
}

function ShapePath({
  shape,
  width,
  height,
  radius,
  offset = 0,
  className,
  stroke,
  strokeWidth,
  strokeLinejoin,
  strokeMiterlimit,
}: ShapePathProps) {
  const common = {
    className,
    fill: "none",
    stroke,
    strokeWidth,
    strokeLinejoin,
    strokeMiterlimit,
  };

  if (shape === "diamond") {
    return (
      <polygon
        {...common}
        points={`${width / 2},${2 - offset} ${width - 2 + offset},${height / 2} ${width / 2},${height - 2 + offset} ${2 - offset},${height / 2}`}
      />
    );
  }
  if (shape === "ellipse" || shape === "circle") {
    return (
      <ellipse
        {...common}
        cx={width / 2}
        cy={height / 2}
        rx={width / 2 - 2 + offset}
        ry={height / 2 - 2 + offset}
      />
    );
  }
  return (
    <rect
      {...common}
      x={1 - offset}
      y={1 - offset}
      width={width - 2 + offset * 2}
      height={height - 2 + offset * 2}
      rx={radius}
    />
  );
}

interface Point {
  x: number;
  y: number;
}

function perimeterPoints(shape: NodeShape, width: number, height: number, count = 12): Point[] {
  const left = 1;
  const top = 1;
  const right = width - 1;
  const bottom = height - 1;
  const points: Point[] = [];

  if (shape === "ellipse" || shape === "circle") {
    const rx = width / 2 - 2;
    const ry = height / 2 - 2;
    for (let index = 0; index < count; index += 1) {
      const angle = (Math.PI * 2 * index) / count;
      points.push({
        x: width / 2 + Math.cos(angle) * rx,
        y: height / 2 + Math.sin(angle) * ry,
      });
    }
    return points;
  }

  if (shape === "diamond") {
    const vertices = [
      { x: width / 2, y: top },
      { x: right, y: height / 2 },
      { x: width / 2, y: bottom },
      { x: left, y: height / 2 },
    ];
    for (let index = 0; index < count; index += 1) {
      const position = (index / count) * 4;
      const segment = Math.floor(position) % 4;
      const t = position - Math.floor(position);
      const from = vertices[segment];
      const to = vertices[(segment + 1) % 4];
      points.push({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });
    }
    return points;
  }

  const perimeter = 2 * (right - left) + 2 * (bottom - top);
  for (let index = 0; index < count; index += 1) {
    let distance = (perimeter * index) / count;
    let point: Point;
    if (distance <= right - left) {
      point = { x: left + distance, y: top };
    } else if ((distance -= right - left) <= bottom - top) {
      point = { x: right, y: top + distance };
    } else if ((distance -= bottom - top) <= right - left) {
      point = { x: right - distance, y: bottom };
    } else {
      distance -= right - left;
      point = { x: left, y: bottom - distance };
    }
    points.push(point);
  }
  return points;
}

interface NodeHaloProps {
  node: DiagramNode;
  width: number;
  height: number;
  selectionOnly?: boolean;
}

const haloHandleStyle: CSSProperties = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  minWidth: 0,
  minHeight: 0,
  transform: "none",
  borderRadius: 0,
  border: 0,
  background: "transparent",
  pointerEvents: "none",
};

/**
 * The visible ring is rendered before the node shape, so the shape fill and
 * selection stroke stay on top. It becomes visible on hover, while the node is
 * selected, or while a connection is being dragged.
 */
export function NodeHaloVisual({ node, width, height, selectionOnly = false }: NodeHaloProps) {
  const theme = useDiagramTheme();
  const connection = useConnection();
  const fromModel = (connection.fromNode?.data as { node?: DiagramNode } | undefined)?.node;
  const isSource = connection.inProgress && connection.fromNode?.id === node.id;
  const isTarget =
    connection.inProgress &&
    fromModel !== undefined &&
    fromModel.id !== node.id &&
    canConnectNodes(fromModel, node);

  if (!selectionOnly && (node.kind === "attribute" || node.kind === "label")) {
    return null;
  }

  const stateClass = selectionOnly
    ? "is-idle"
    : isSource
      ? "is-source"
      : isTarget
        ? "is-target"
        : connection.inProgress
          ? "is-invalid"
          : "is-idle";
  const shape =
    node.kind === "relationship"
      ? "diamond"
      : node.kind === "extension"
        ? "circle"
        : node.kind === "attribute"
          ? "ellipse"
          : "rectangle";

  return (
    <svg
      className="eer-halo-visual"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
    >
      <ShapePath
        shape={shape}
        width={width}
        height={height}
        radius={0}
        offset={2}
        className={`eer-halo-visible ${stateClass}`}
        stroke="var(--erd-connection-halo)"
        strokeWidth={theme.connectionHaloWidth}
        strokeLinejoin="miter"
        strokeMiterlimit={10}
      />
    </svg>
  );
}

/**
 * Full-shape handle and invisible target handles. The hit path only receives
 * pointer events on its stroke, leaving the node interior free for selection
 * and dragging.
 */
export function NodeHaloHandle({ node, width, height }: NodeHaloProps) {
  const theme = useDiagramTheme();

  if (node.kind === "label") return null;

  if (node.kind === "attribute") {
    return (
      <Handle
        id="halo"
        type="source"
        position={Position.Top}
        className="eer-edge-anchor"
        style={{
          opacity: 0,
          pointerEvents: "none",
          width: 1,
          height: 1,
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          border: 0,
          background: "transparent",
        }}
      />
    );
  }

  const shape =
    node.kind === "relationship"
      ? "diamond"
      : node.kind === "extension"
        ? "circle"
        : "rectangle";
  const radius = node.kind === "entity" ? theme.nodeRadius : 0;
  const targets = perimeterPoints(shape, width, height);

  return (
    <>
      <Handle
        id="halo"
        type="source"
        position={Position.Top}
        className="eer-halo-handle"
        style={haloHandleStyle}
        aria-label="Connection border"
      >
        <svg
          className="eer-halo-svg"
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          aria-hidden="true"
        >
          <ShapePath
            shape={shape}
            width={width}
            height={height}
            radius={radius}
            className="eer-halo-hit"
            stroke="transparent"
            strokeWidth={Math.max(12, theme.connectionHaloWidth + 8)}
          />
        </svg>
      </Handle>
      {targets.map((point, index) => (
        <Handle
          key={`${node.id}-halo-target-${index}`}
          id={`halo-target-${index}`}
          type="target"
          position={Position.Top}
          className="eer-halo-target"
          aria-hidden="true"
          style={{
            left: point.x,
            top: point.y,
            width: 1,
            height: 1,
            transform: "translate(-50%, -50%)",
            opacity: 0,
            pointerEvents: "none",
            border: 0,
            background: "transparent",
          }}
        />
      ))}
    </>
  );
}

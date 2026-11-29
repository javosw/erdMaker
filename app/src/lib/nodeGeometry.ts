import type { InternalNode } from "@xyflow/react";
import type { ConnectionSide, DiagramNode } from "../domain/types";
import { NODE_SIZE } from "./flowMapping";

export type NodeShape = "rectangle" | "diamond" | "ellipse" | "circle";

export interface Point {
  x: number;
  y: number;
}

export interface NodeBox {
  kind: DiagramNode["kind"];
  shape: NodeShape;
  x: number;
  y: number;
  width: number;
  height: number;
  center: Point;
}

export function getNodeShape(node: DiagramNode): NodeShape {
  if (node.kind === "relationship") return "diamond";
  if (node.kind === "attribute") return "ellipse";
  if (node.kind === "extension") return "circle";
  return "rectangle";
}

export function getFlowNodeBox(node: InternalNode | undefined): NodeBox | null {
  if (!node) return null;
  const domainNode = (node.data as { node?: DiagramNode } | undefined)?.node;
  if (!domainNode) return null;
  const fallback = NODE_SIZE[domainNode.kind];
  const width = node.measured?.width ?? node.width ?? fallback.width;
  const height = node.measured?.height ?? node.height ?? fallback.height;
  const position = node.internals.positionAbsolute;
  return {
    kind: domainNode.kind,
    shape: getNodeShape(domainNode),
    x: position.x,
    y: position.y,
    width,
    height,
    center: { x: position.x + width / 2, y: position.y + height / 2 },
  };
}

function cardinalPoint(
  box: NodeBox,
  side: ConnectionSide,
): Point | null {
  if (side === "auto") return null;
  const { center, width, height } = box;
  switch (side) {
    case "e":
      return { x: center.x + width / 2, y: center.y };
    case "w":
      return { x: center.x - width / 2, y: center.y };
    case "n":
      return { x: center.x, y: center.y - height / 2 };
    case "s":
      return { x: center.x, y: center.y + height / 2 };
    default:
      return null;
  }
}

/**
 * Returns the point where a ray from the node center toward `toward` crosses
 * the actual node shape. This keeps lines attached to diamonds, ellipses and
 * circles instead of their rectangular bounding boxes/handles.
 */
export function boundaryPoint(
  box: NodeBox | null,
  toward: Point,
  side?: ConnectionSide,
): Point | null {
  if (!box) return null;
  if (side && side !== "auto") {
    const point = cardinalPoint(box, side);
    if (point) return point;
  }

  const dx = toward.x - box.center.x;
  const dy = toward.y - box.center.y;
  const length = Math.hypot(dx, dy);
  if (!length) return null;
  const ux = dx / length;
  const uy = dy / length;
  const halfW = box.width / 2;
  const halfH = box.height / 2;

  let t: number;
  if (box.shape === "diamond") {
    t = 1 / (Math.abs(ux) / halfW + Math.abs(uy) / halfH);
  } else if (box.shape === "ellipse" || box.shape === "circle") {
    t = 1 / Math.hypot(ux / halfW, uy / halfH);
  } else {
    const tx = Math.abs(ux) > 0.0001 ? Math.abs(halfW / ux) : Number.POSITIVE_INFINITY;
    const ty = Math.abs(uy) > 0.0001 ? Math.abs(halfH / uy) : Number.POSITIVE_INFINITY;
    t = Math.min(tx, ty);
  }

  return { x: box.center.x + ux * t, y: box.center.y + uy * t };
}

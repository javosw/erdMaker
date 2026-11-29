import { getStraightPath, type ConnectionLineComponentProps } from "@xyflow/react";
import { boundaryPoint, getFlowNodeBox } from "../../lib/nodeGeometry";
import { useDiagramTheme } from "../../store/useDiagramTheme";

/**
 * Starts the connection preview at the real border of the source shape instead
 * of the (full-node) halo handle position at the top center.
 */
export function EerConnectionLine({
  fromNode,
  fromX,
  fromY,
  toX,
  toY,
  connectionStatus,
}: ConnectionLineComponentProps) {
  const theme = useDiagramTheme();
  const sourceBox = getFlowNodeBox(fromNode);
  const start =
    boundaryPoint(sourceBox, { x: toX, y: toY }) ?? { x: fromX, y: fromY };
  const [path] = getStraightPath({
    sourceX: start.x,
    sourceY: start.y,
    targetX: toX,
    targetY: toY,
  });
  const invalid = connectionStatus === "invalid";
  const stroke = invalid ? "var(--erd-selection)" : "var(--erd-edge)";

  return (
    <g className="eer-connection-line">
      <path
        d={path}
        fill="none"
        stroke={stroke}
        strokeWidth={theme.edgeWidth}
        strokeDasharray={invalid ? "4 4" : undefined}
        strokeLinecap="round"
      />
      <circle cx={toX} cy={toY} r={2.5} fill={stroke} />
    </g>
  );
}

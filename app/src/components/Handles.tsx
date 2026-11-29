import { Handle, Position } from "@xyflow/react";

const EDGE_DIRECTIONS = [
  { id: "n", position: Position.Top, style: { left: "50%" } },
  { id: "ne", position: Position.Top, style: { left: "75%" } },
  { id: "e", position: Position.Right, style: { top: "50%" } },
  { id: "se", position: Position.Bottom, style: { left: "75%" } },
  { id: "s", position: Position.Bottom, style: { left: "50%" } },
  { id: "sw", position: Position.Bottom, style: { left: "25%" } },
  { id: "w", position: Position.Left, style: { top: "50%" } },
  { id: "nw", position: Position.Top, style: { left: "25%" } },
] as const;

export function EntityTargetHandles() {
  return (
    <>
      {EDGE_DIRECTIONS.map((direction) => (
        <Handle
          key={direction.id}
          id={`t-${direction.id}`}
          type="target"
          position={direction.position}
          style={direction.style}
          className="eer-handle"
        />
      ))}
    </>
  );
}

export function RelationshipHandles() {
  return (
    <>
      {EDGE_DIRECTIONS.map((direction) => (
        <Handle
          key={direction.id}
          id={`s-${direction.id}`}
          type="source"
          position={direction.position}
          style={direction.style}
          className="eer-handle"
        />
      ))}
      <Handle
        id="rel-in"
        type="target"
        position={Position.Top}
        style={{ left: "50%", top: "50%", transform: "translate(-50%, -50%)" }}
        className="eer-handle eer-handle-center"
      />
    </>
  );
}

export function AttributeHandles() {
  return (
    <>
      {EDGE_DIRECTIONS.map((direction) => (
        <Handle
          key={direction.id}
          id={`t-${direction.id}`}
          type="target"
          position={direction.position}
          style={direction.style}
          className="eer-handle"
        />
      ))}
      <Handle
        id="attr-out"
        type="source"
        position={Position.Bottom}
        style={{ left: "50%", bottom: 0 }}
        className="eer-handle"
      />
    </>
  );
}

export function ExtensionSourceHandles() {
  return (
    <>
      {EDGE_DIRECTIONS.map((direction) => (
        <Handle
          key={direction.id}
          id={`ext-${direction.id}`}
          type="source"
          position={direction.position}
          style={direction.style}
          className="eer-handle"
        />
      ))}
    </>
  );
}

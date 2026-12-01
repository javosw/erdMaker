import { MousePointer2 } from "lucide-react";
import { useDiagramStore } from "../store/useDiagramStore";

export function StatusBar() {
  const document = useDiagramStore((state) => state.document);
  const selectedIds = useDiagramStore((state) => state.selectedIds);
  const selectedConnectionId = useDiagramStore((state) => state.selectedConnectionId);
  const entities = document.nodes.filter((node) => node.kind === "entity").length;
  const relationships = document.nodes.filter((node) => node.kind === "relationship").length;

  return (
    <footer className="status-bar">
      <div className="status-left">
        <span>
          {entities} {entities === 1 ? "entity" : "entities"}
        </span>
        <span>
          {relationships} {relationships === 1 ? "relationship" : "relationships"}
        </span>
        <span>
          {document.connections.length}{" "}
          {document.connections.length === 1 ? "connection" : "connections"}
        </span>
        {selectedIds.length > 0 && <span className="status-selected">{selectedIds.length} selected</span>}
        {selectedConnectionId && (
          <span className="status-selected">1 connection selected</span>
        )}
      </div>
      <div className="status-hints">
        <MousePointer2 size={13} />
        <span>
          {selectedConnectionId
            ? "Double-click: connection details · Delete: remove connection"
            : "Drag: pan · Shift+drag: select box · Ctrl/Cmd/Shift+click: multi-select · Double-click: properties"}
        </span>
      </div>
    </footer>
  );
}

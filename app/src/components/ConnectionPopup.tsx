import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type {
  Connection,
  ConnectionSide,
  ExtensionCardinality,
  ExtensionKind,
  Participation,
} from "../domain/types";
import { getNode } from "../domain/document";
import { parseExtensionChildSelectionId } from "../domain/edgeSelection";
import { useDiagramStore } from "../store/useDiagramStore";
import { statusBarTop } from "../lib/layout";

interface ConnectionPopupProps {
  connectionId: string;
  x: number;
  y: number;
  onClose: () => void;
}

const MIN_LABEL: Record<Connection["min"], string> = {
  "": "Undefined",
  zero: "Zero",
  one: "One",
};

const MAX_LABEL: Record<Connection["max"], string> = {
  "": "Undefined",
  one: "One",
  many: "Many",
};

const SIDE_LABEL: Record<ConnectionSide, string> = {
  auto: "Auto",
  e: "Right",
  s: "Bottom",
  w: "Left",
  n: "Top",
};

const EXTENSION_KIND_LABEL: Record<ExtensionKind, string> = {
  undefined: "Not set",
  specialize: "Specialization",
  union: "Union",
};

const PARTICIPATION_LABEL: Record<Participation, string> = {
  partial: "Partial",
  total: "Total",
};

const EXTENSION_CARDINALITY_LABEL: Record<ExtensionCardinality, string> = {
  disjoint: "Disjoint",
  overlap: "Overlap",
};

export function ConnectionPopup({ connectionId, x, y, onClose }: ConnectionPopupProps) {
  const document = useDiagramStore((state) => state.document);
  const deleteConnection = useDiagramStore((state) => state.deleteConnection);
  const deleteExtensionChild = useDiagramStore((state) => state.deleteExtensionChild);
  const [position, setPosition] = useState({ left: x + 12, top: y + 12 });
  const popupRef = useRef<HTMLDivElement>(null);

  const extensionSelection = parseExtensionChildSelectionId(connectionId);
  const connection = extensionSelection
    ? undefined
    : document.connections.find((item) => item.id === connectionId);
  const relationship = connection ? getNode(document, connection.relationshipId) : undefined;
  const entity = connection ? getNode(document, connection.entityId) : undefined;
  const extension = extensionSelection
    ? getNode(document, extensionSelection.extensionId)
    : undefined;
  const extensionParent =
    extension?.kind === "extension" && extension.parentId
      ? getNode(document, extension.parentId)
      : undefined;
  const extensionChild = extensionSelection
    ? getNode(document, extensionSelection.entityId)
    : undefined;

  useLayoutEffect(() => {
    const popup = popupRef.current;
    if (!popup) return;
    const rect = popup.getBoundingClientRect();
    setPosition({
      left: Math.max(8, Math.min(x + 12, window.innerWidth - rect.width - 12)),
      top: Math.max(8, Math.min(y + 12, statusBarTop() - rect.height - 12)),
    });
  }, [connectionId, x, y]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (popupRef.current?.contains(event.target as Node)) return;
      onClose();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  if (extensionSelection) {
    if (extension?.kind !== "extension" || extensionChild?.kind !== "entity") return null;
    const parentLabel =
      extensionParent?.kind === "entity" ? extensionParent.name : extension.parentId ?? "—";
    const title =
      extension.extensionKind === "union"
        ? "Union connection"
        : extension.extensionKind === "specialize"
          ? "Specialization connection"
          : "Extension connection";

    return (
      <div
        ref={popupRef}
        className="connection-popup"
        role="dialog"
        aria-label="Connection details"
        style={{ left: position.left, top: position.top }}
      >
        <div className="connection-popup-head">
          <div>
            <span className="inspector-kicker">{title}</span>
            <strong>
              {parentLabel} → {extensionChild.name}
            </strong>
          </div>
          <button type="button" className="icon-button" onClick={onClose} title="Close">
            ×
          </button>
        </div>
        <dl className="connection-popup-grid">
          <div>
            <dt>Parent entity</dt>
            <dd>{parentLabel}</dd>
          </div>
          <div>
            <dt>Child entity</dt>
            <dd>{extensionChild.name}</dd>
          </div>
          <div>
            <dt>Type</dt>
            <dd>{EXTENSION_KIND_LABEL[extension.extensionKind]}</dd>
          </div>
          <div>
            <dt>Participation</dt>
            <dd>{PARTICIPATION_LABEL[extension.participation]}</dd>
          </div>
          {extension.extensionKind === "specialize" && (
            <div>
              <dt>Cardinality</dt>
              <dd>{EXTENSION_CARDINALITY_LABEL[extension.cardinality]}</dd>
            </div>
          )}
        </dl>
        <button
          type="button"
          className="button danger connection-popup-delete"
          onClick={() => {
            deleteExtensionChild(extension.id, extensionChild.id);
            onClose();
          }}
        >
          Delete connection
        </button>
      </div>
    );
  }

  if (!connection || relationship?.kind !== "relationship") return null;

  return (
    <div
      ref={popupRef}
      className="connection-popup"
      role="dialog"
      aria-label="Connection details"
      style={{ left: position.left, top: position.top }}
    >
      <div className="connection-popup-head">
        <div>
          <span className="inspector-kicker">Connection</span>
          <strong>
            {relationship.name} → {entity?.kind === "entity" ? entity.name : connection.entityId}
          </strong>
        </div>
        <button type="button" className="icon-button" onClick={onClose} title="Close">
          ×
        </button>
      </div>
      <dl className="connection-popup-grid">
        <div>
          <dt>Relationship</dt>
          <dd>{relationship.name}</dd>
        </div>
        <div>
          <dt>Entity</dt>
          <dd>{entity?.kind === "entity" ? entity.name : connection.entityId}</dd>
        </div>
        <div>
          <dt>Min</dt>
          <dd>{MIN_LABEL[connection.min]}</dd>
        </div>
        <div>
          <dt>Max</dt>
          <dd>{MAX_LABEL[connection.max]}</dd>
        </div>
        <div>
          <dt>Role</dt>
          <dd>{connection.role || "—"}</dd>
        </div>
        <div>
          <dt>Exact min</dt>
          <dd>{connection.exactMin || "—"}</dd>
        </div>
        <div>
          <dt>Exact max</dt>
          <dd>{connection.exactMax || "—"}</dd>
        </div>
        <div>
          <dt>Relationship side</dt>
          <dd>{SIDE_LABEL[connection.sourceSide ?? "auto"]}</dd>
        </div>
        <div>
          <dt>Entity side</dt>
          <dd>{SIDE_LABEL[connection.targetSide ?? "auto"]}</dd>
        </div>
        <div>
          <dt>Relationship type</dt>
          <dd>{relationship.weak ? "Identifying" : "Regular"}</dd>
        </div>
      </dl>
      <button
        type="button"
        className="button danger connection-popup-delete"
        onClick={() => {
          deleteConnection(connection.id);
          onClose();
        }}
      >
        Delete connection
      </button>
    </div>
  );
}

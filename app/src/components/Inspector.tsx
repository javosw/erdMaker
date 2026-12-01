import { useEffect, useMemo, useRef, useState } from "react";
import { useReactFlow, useViewport } from "@xyflow/react";
import { useDiagramStore } from "../store/useDiagramStore";
import { useUiStore } from "../store/useUiStore";
import { clampLabelSize, getNode } from "../domain/document";
import type {
  AttributeNode,
  CardinalityMax,
  CardinalityMin,
  ConnectionSide,
  EntityNode,
  ExtensionNode,
  LabelNode,
  RelationshipNode,
} from "../domain/types";
import { nodeSize } from "../lib/flowMapping";
import { AddNodeButton } from "./AddNodeButton";
import { CommitInput, CommitTextarea } from "./CommitInput";

const KIND_LABEL: Record<string, string> = {
  entity: "Entity",
  relationship: "Relationship",
  attribute: "Attribute",
  extension: "Extension",
  label: "Label",
};

const ENTITY_KIND_LABEL: Record<EntityNode["entityKind"], string> = {
  regular: "Regular",
  weak: "Weak",
  associative: "Associative",
};

/** Select the new node and open its inspector after the button confirmation. */
function revealAddedNode(id: string) {
  const store = useDiagramStore.getState();
  if (!getNode(store.document, id)) return;
  store.selectOnly(id);
  useUiStore.getState().openInspector(id);
}

function ConnectionEditor({ connectionId }: { connectionId: string }) {
  const document = useDiagramStore((state) => state.document);
  const updateConnection = useDiagramStore((state) => state.updateConnection);
  const deleteConnection = useDiagramStore((state) => state.deleteConnection);
  const connection = document.connections.find((item) => item.id === connectionId);
  if (!connection) return null;
  const entity = getNode(document, connection.entityId);

  return (
    <div className="connection-card">
      <div className="connection-card-head">
        <strong>{entity?.kind === "entity" ? entity.name : connection.entityId}</strong>
        <button
          type="button"
          className="icon-button danger"
          onClick={() => deleteConnection(connection.id)}
          title="Remove connection"
        >
          ×
        </button>
      </div>
      <div className="field-grid two">
        <label>
          Min
          <select
            value={connection.min}
            onChange={(event) =>
              updateConnection(connection.id, {
                min: event.target.value as CardinalityMin,
              })
            }
          >
            <option value="">Undefined</option>
            <option value="zero">Zero</option>
            <option value="one">One</option>
          </select>
        </label>
        <label>
          Max
          <select
            value={connection.max}
            onChange={(event) =>
              updateConnection(connection.id, {
                max: event.target.value as CardinalityMax,
              })
            }
          >
            <option value="">Undefined</option>
            <option value="one">One</option>
            <option value="many">Many</option>
          </select>
        </label>
      </div>
      <div className="field-grid two">
        <label>
          Exact min
          <CommitInput
            value={connection.exactMin}
            maxLength={7}
            onCommit={(value) => updateConnection(connection.id, { exactMin: value })}
          />
        </label>
        <label>
          Exact max
          <CommitInput
            value={connection.exactMax}
            maxLength={7}
            onCommit={(value) => updateConnection(connection.id, { exactMax: value })}
          />
        </label>
      </div>
      <label>
        Role
        <CommitInput
          value={connection.role}
          maxLength={40}
          onCommit={(value) => updateConnection(connection.id, { role: value })}
        />
      </label>
      <div className="field-grid two">
        <label>
          Relationship side
          <select
            value={connection.sourceSide ?? "auto"}
            onChange={(event) =>
              updateConnection(connection.id, {
                sourceSide: event.target.value as ConnectionSide,
              })
            }
          >
            <option value="auto">Auto</option>
            <option value="e">Right</option>
            <option value="s">Bottom</option>
            <option value="w">Left</option>
            <option value="n">Top</option>
          </select>
        </label>
        <label>
          Entity side
          <select
            value={connection.targetSide ?? "auto"}
            onChange={(event) =>
              updateConnection(connection.id, {
                targetSide: event.target.value as ConnectionSide,
              })
            }
          >
            <option value="auto">Auto</option>
            <option value="e">Right</option>
            <option value="s">Bottom</option>
            <option value="w">Left</option>
            <option value="n">Top</option>
          </select>
        </label>
      </div>
    </div>
  );
}

function EntityInspector({ node }: { node: EntityNode }) {
  const updateNode = useDiagramStore((state) => state.updateNode);
  const addAttribute = useDiagramStore((state) => state.addAttribute);
  const addExtension = useDiagramStore((state) => state.addExtension);
  const flashAddedNode = useUiStore((state) => state.flashAddedNode);
  const duplicateNode = useDiagramStore((state) => state.duplicateNode);
  const deleteNodes = useDiagramStore((state) => state.deleteNodes);

  return (
    <>
      <label>
        Name
        <CommitInput
          value={node.name}
          maxLength={80}
          data-autoselect
          onCommit={(name) => updateNode(node.id, { name })}
        />
      </label>
      <fieldset>
        <legend>Type</legend>
        <div className="radio-row">
          {(["regular", "weak", "associative"] as const).map((kind) => (
            <label key={kind} className="radio-chip">
              <input
                type="radio"
                name={`entity-kind-${node.id}`}
                checked={node.entityKind === kind}
                onChange={() => updateNode(node.id, { entityKind: kind })}
              />
              {ENTITY_KIND_LABEL[kind]}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="button-row wrap">
        <AddNodeButton
          label="New Attribute"
          onAdd={() => {
            const id = addAttribute(node.id, undefined, undefined, false);
            if (id) flashAddedNode(id);
            return id;
          }}
          onConfirmed={revealAddedNode}
        />
        <AddNodeButton
          label="Extend"
          onAdd={() => {
            const id = addExtension(node.id, undefined, undefined, false);
            if (id) flashAddedNode(id);
            return id;
          }}
          onConfirmed={revealAddedNode}
        />
      </div>
      <div className="button-row wrap">
        <button type="button" className="button ghost" onClick={() => duplicateNode(node.id)}>
          Duplicate
        </button>
        <button type="button" className="button danger" onClick={() => deleteNodes([node.id])}>
          Delete
        </button>
      </div>
    </>
  );
}

function RelationshipInspector({ node }: { node: RelationshipNode }) {
  const document = useDiagramStore((state) => state.document);
  const updateNode = useDiagramStore((state) => state.updateNode);
  const addAttribute = useDiagramStore((state) => state.addAttribute);
  const flashAddedNode = useUiStore((state) => state.flashAddedNode);
  const addConnection = useDiagramStore((state) => state.addConnection);
  const duplicateNode = useDiagramStore((state) => state.duplicateNode);
  const deleteNodes = useDiagramStore((state) => state.deleteNodes);
  const [newEntityId, setNewEntityId] = useState("");
  const connections = document.connections.filter(
    (connection) => connection.relationshipId === node.id,
  );
  const entities = document.nodes.filter(
    (item): item is EntityNode => item.kind === "entity",
  );
  const availableEntities = entities.filter(
    (entity) => !connections.some((connection) => connection.entityId === entity.id),
  );

  return (
    <>
      <label>
        Name
        <CommitInput
          value={node.name}
          maxLength={80}
          data-autoselect
          onCommit={(name) => updateNode(node.id, { name })}
        />
      </label>
      <fieldset>
        <legend>Type</legend>
        <label className="inline-check">
          <input
            type="checkbox"
            checked={node.weak}
            onChange={(event) => updateNode(node.id, { weak: event.target.checked })}
          />
          Identifying
        </label>
      </fieldset>
      <div className="button-row wrap">
        <AddNodeButton
          label="New Attribute"
          onAdd={() => {
            const id = addAttribute(node.id, undefined, undefined, false);
            if (id) flashAddedNode(id);
            return id;
          }}
          onConfirmed={revealAddedNode}
        />
      </div>
      <div className="inspector-section">
        <div className="section-title">Connections</div>
        {connections.length === 0 && <p className="muted">No connections yet.</p>}
        {connections.map((connection) => (
          <ConnectionEditor key={connection.id} connectionId={connection.id} />
        ))}
        {availableEntities.length > 0 && (
          <div className="add-connection-row">
            <select value={newEntityId} onChange={(event) => setNewEntityId(event.target.value)}>
              <option value="">Select an Entity</option>
              {availableEntities.map((entity) => (
                <option key={entity.id} value={entity.id}>
                  {entity.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="button secondary"
              disabled={!newEntityId}
              onClick={() => {
                if (newEntityId) {
                  addConnection(node.id, newEntityId);
                  setNewEntityId("");
                }
              }}
            >
              Add Connection
            </button>
          </div>
        )}
      </div>
      <div className="button-row wrap">
        <button type="button" className="button ghost" onClick={() => duplicateNode(node.id)}>
          Duplicate
        </button>
        <button type="button" className="button danger" onClick={() => deleteNodes([node.id])}>
          Delete
        </button>
      </div>
    </>
  );
}

function AttributeInspector({ node }: { node: AttributeNode }) {
  const document = useDiagramStore((state) => state.document);
  const updateNode = useDiagramStore((state) => state.updateNode);
  const addAttribute = useDiagramStore((state) => state.addAttribute);
  const flashAddedNode = useUiStore((state) => state.flashAddedNode);
  const duplicateNode = useDiagramStore((state) => state.duplicateNode);
  const deleteNodes = useDiagramStore((state) => state.deleteNodes);
  const parent = getNode(document, node.parentId);
  const parentIsWeak = parent?.kind === "entity" && parent.entityKind === "weak";
  const canAddToParent =
    parent?.kind === "entity" || parent?.kind === "relationship" || parent?.kind === "attribute";
  const flagLabels: Array<[keyof AttributeNode["flags"], string]> = [
    ["unique", parentIsWeak ? "Partially Unique" : "Unique"],
    ["multivalued", "Multivalued"],
    ["optional", "Optional"],
    ["composite", "Composite"],
    ["derived", "Derived"],
  ];

  return (
    <>
      <label>
        Name
        <CommitInput
          value={node.name}
          maxLength={80}
          data-autoselect
          onCommit={(name) => updateNode(node.id, { name })}
        />
      </label>
      <p className="muted">
        Parent: <strong>{parent?.kind === "entity" || parent?.kind === "relationship" || parent?.kind === "attribute" ? (parent as { name?: string }).name ?? parent.id : "unattached"}</strong>
      </p>
      <fieldset>
        <legend>Type</legend>
        <div className="check-grid">
          {flagLabels.map(([key, label]) => (
            <label key={key} className="inline-check">
              <input
                type="checkbox"
                checked={Boolean(node.flags[key])}
                onChange={(event) =>
                  updateNode(node.id, {
                    flags: { [key]: event.target.checked },
                  })
                }
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      {canAddToParent && (
        <AddNodeButton
          label="Add Attribute to Parent"
          onAdd={() => {
            if (!parent) return null;
            const id = addAttribute(parent.id, undefined, undefined, false);
            if (id) flashAddedNode(id);
            return id;
          }}
          onConfirmed={revealAddedNode}
        />
      )}
      {node.flags.composite && (
        <AddNodeButton
          label="New Attribute"
          onAdd={() => {
            const id = addAttribute(node.id, undefined, undefined, false);
            if (id) flashAddedNode(id);
            return id;
          }}
          onConfirmed={revealAddedNode}
        />
      )}
      <div className="button-row wrap">
        <button type="button" className="button ghost" onClick={() => duplicateNode(node.id)}>
          Duplicate
        </button>
        <button type="button" className="button danger" onClick={() => deleteNodes([node.id])}>
          Delete
        </button>
      </div>
    </>
  );
}

function ExtensionInspector({ node }: { node: ExtensionNode }) {
  const document = useDiagramStore((state) => state.document);
  const updateNode = useDiagramStore((state) => state.updateNode);
  const duplicateNode = useDiagramStore((state) => state.duplicateNode);
  const deleteNodes = useDiagramStore((state) => state.deleteNodes);
  const parent = getNode(document, node.parentId);
  const entities = document.nodes.filter(
    (item): item is EntityNode => item.kind === "entity" && item.id !== node.parentId,
  );

  return (
    <>
      <label>
        Type
        <select
          value={node.extensionKind}
          onChange={(event) =>
            updateNode(node.id, {
              extensionKind: event.target.value as ExtensionNode["extensionKind"],
            })
          }
        >
          <option value="specialize">Specialization</option>
          <option value="union">Union</option>
        </select>
      </label>
      <label>
        Participation
        <select
          value={node.participation}
          onChange={(event) =>
            updateNode(node.id, {
              participation: event.target.value as ExtensionNode["participation"],
            })
          }
        >
          <option value="partial">Partial</option>
          <option value="total">Total</option>
        </select>
      </label>
      {node.extensionKind === "specialize" && (
        <label>
          Cardinality
          <select
            value={node.cardinality}
            onChange={(event) =>
              updateNode(node.id, {
                cardinality: event.target.value as ExtensionNode["cardinality"],
              })
            }
          >
            <option value="disjoint">Disjoint</option>
            <option value="overlap">Overlap</option>
          </select>
        </label>
      )}
      <div className="inspector-section">
        <div className="section-title">
          {parent?.kind === "entity" ? (
            <>
              <strong>{parent.name}</strong>{" "}
              {node.extensionKind === "union" ? "is a Union of:" : "specializes at:"}
            </>
          ) : (
            "Child entities"
          )}
        </div>
        <div className="check-grid">
          {entities.map((entity) => (
            <label key={entity.id} className="inline-check">
              <input
                type="checkbox"
                checked={node.childIds.includes(entity.id)}
                onChange={(event) =>
                  updateNode(node.id, {
                    childIds: event.target.checked
                      ? [...node.childIds, entity.id]
                      : node.childIds.filter((id) => id !== entity.id),
                  })
                }
              />
              {entity.name}
            </label>
          ))}
        </div>
      </div>
      <div className="button-row wrap">
        <button type="button" className="button ghost" onClick={() => duplicateNode(node.id)}>
          Duplicate
        </button>
        <button type="button" className="button danger" onClick={() => deleteNodes([node.id])}>
          Delete
        </button>
      </div>
    </>
  );
}

function LabelInspector({ node }: { node: LabelNode }) {
  const updateNode = useDiagramStore((state) => state.updateNode);
  const duplicateNode = useDiagramStore((state) => state.duplicateNode);
  const deleteNodes = useDiagramStore((state) => state.deleteNodes);

  return (
    <>
      <label>
        Text
        <CommitTextarea
          value={node.text}
          rows={4}
          data-autoselect
          onCommit={(text) => updateNode(node.id, { text })}
        />
      </label>
      <div className="field-grid two">
        <label>
          Width
          <CommitInput
            type="number"
            value={String(node.width)}
            onCommit={(value) => {
              const next = { ...node, width: Number(value) || 160 };
              clampLabelSize(next);
              updateNode(node.id, { width: next.width });
            }}
          />
        </label>
        <label>
          Height
          <CommitInput
            type="number"
            value={String(node.height)}
            onCommit={(value) => {
              const next = { ...node, height: Number(value) || 60 };
              clampLabelSize(next);
              updateNode(node.id, { height: next.height });
            }}
          />
        </label>
      </div>
      <label className="inline-check">
        <input
          type="checkbox"
          checked={node.wrapText !== false}
          onChange={(event) => updateNode(node.id, { wrapText: event.target.checked })}
        />
        Wrap text
      </label>
      <div className="button-row wrap">
        <button type="button" className="button ghost" onClick={() => duplicateNode(node.id)}>
          Duplicate
        </button>
        <button type="button" className="button danger" onClick={() => deleteNodes([node.id])}>
          Delete
        </button>
      </div>
    </>
  );
}

export function Inspector() {
  const document = useDiagramStore((state) => state.document);
  const selectedIds = useDiagramStore((state) => state.selectedIds);
  const inspectorNodeId = useUiStore((state) => state.inspectorNodeId);
  const closeInspector = useUiStore((state) => state.closeInspector);
  const { flowToScreenPosition } = useReactFlow();
  const viewport = useViewport(); // Re-position the popup when the canvas moves or zooms.

  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [windowSize, setWindowSize] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onResize = () =>
      setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const node =
    inspectorNodeId && selectedIds.includes(inspectorNodeId)
      ? getNode(document, inspectorNodeId)
      : undefined;

  useEffect(() => {
    setDragOffset({ x: 0, y: 0 });
  }, [node?.id]);

  // Legacy behaviour: opening an inspector focuses its name field and selects
  // the current text, so a new element can be renamed immediately.
  useEffect(() => {
    if (!node) return;
    const frame = window.requestAnimationFrame(() => {
      const field = bodyRef.current?.querySelector<
        HTMLInputElement | HTMLTextAreaElement
      >("[data-autoselect]");
      if (!field) return;
      field.focus();
      field.select();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [node?.id]);

  const basePosition = useMemo(() => {
    if (!node) return { left: 0, top: 0 };
    const size = nodeSize(node);
    const right = flowToScreenPosition({ x: node.x + size.width + 16, y: node.y });
    const left = flowToScreenPosition({ x: node.x - 384, y: node.y });
    const x = right.x + 360 > windowSize.width ? left.x : right.x;
    return {
      left: Math.max(12, Math.min(x, windowSize.width - 376)),
      top: Math.max(76, Math.min(right.y, Math.max(76, windowSize.height - 240))),
    };
  }, [flowToScreenPosition, node, viewport, windowSize]);

  if (!node) return null;

  const top = Math.max(
    76,
    Math.min(basePosition.top + dragOffset.y, Math.max(76, windowSize.height - 240)),
  );
  const position = {
    left: Math.max(
      12,
      Math.min(basePosition.left + dragOffset.x, windowSize.width - 376),
    ),
    top,
  };
  const maxHeight = Math.min(620, Math.max(220, windowSize.height - top - 12));

  return (
    <div
      className="inspector-popup"
      data-node-id={node.id}
      style={{ ...position, maxHeight }}
    >
      <div
        className="inspector-head inspector-drag-handle"
        style={{ touchAction: "none" }}
        onPointerDown={(event) => {
          if ((event.target as HTMLElement).closest("button, input, select, textarea")) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          dragRef.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            originX: dragOffset.x,
            originY: dragOffset.y,
          };
        }}
        onPointerMove={(event) => {
          const drag = dragRef.current;
          if (!drag || drag.pointerId !== event.pointerId) return;
          setDragOffset({
            x: drag.originX + event.clientX - drag.startX,
            y: drag.originY + event.clientY - drag.startY,
          });
        }}
        onPointerUp={(event) => {
          if (dragRef.current?.pointerId === event.pointerId) {
            dragRef.current = null;
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
        }}
        onPointerCancel={() => {
          dragRef.current = null;
        }}
      >
        <div>
          <span className="inspector-kicker">{KIND_LABEL[node.kind]}</span>
          <strong>
            {node.kind === "entity" ||
            node.kind === "relationship" ||
            node.kind === "attribute"
              ? node.name
              : KIND_LABEL[node.kind]}
          </strong>
        </div>
        <button type="button" className="icon-button" onClick={closeInspector} title="Close">
          ×
        </button>
      </div>
      <div className="inspector-body" ref={bodyRef}>
        {node.kind === "entity" && <EntityInspector node={node} />}
        {node.kind === "relationship" && <RelationshipInspector node={node} />}
        {node.kind === "attribute" && <AttributeInspector node={node} />}
        {node.kind === "extension" && <ExtensionInspector node={node} />}
        {node.kind === "label" && <LabelInspector node={node} />}
      </div>
    </div>
  );
}


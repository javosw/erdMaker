import type { DiagramNode, EntityNode, ExtensionNode } from "./types";

function extensionAcceptsChild(extension: ExtensionNode, entity: EntityNode): boolean {
  return (
    extension.extensionKind !== "undefined" &&
    extension.parentId !== null &&
    extension.parentId !== entity.id &&
    !extension.childIds.includes(entity.id)
  );
}

/**
 * Determines whether two diagram elements can be connected by dragging their
 * halo. Relationship/entity links use the connection table; extension links
 * only add child entities, matching the original editor's parent + children
 * model. The extension parent itself is fixed and is never changed by a drag.
 */
export function canConnectNodes(source: DiagramNode, target: DiagramNode): boolean {
  if (source.id === target.id) return false;

  if (source.kind === "relationship" && target.kind === "entity") return true;
  if (source.kind === "entity" && target.kind === "relationship") return true;

  if (source.kind === "extension" && target.kind === "entity") {
    return extensionAcceptsChild(source, target);
  }
  if (source.kind === "entity" && target.kind === "extension") {
    return extensionAcceptsChild(target, source);
  }

  return false;
}

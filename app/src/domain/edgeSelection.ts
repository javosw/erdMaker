const EXTENSION_CHILD_PREFIX = "extension-child:";

export interface ExtensionChildSelection {
  extensionId: string;
  entityId: string;
}

export function extensionChildSelectionId(
  extensionId: string,
  entityId: string,
): string {
  return `${EXTENSION_CHILD_PREFIX}${encodeURIComponent(extensionId)}:${encodeURIComponent(entityId)}`;
}

export function parseExtensionChildSelectionId(
  value: string | null | undefined,
): ExtensionChildSelection | null {
  if (!value?.startsWith(EXTENSION_CHILD_PREFIX)) return null;
  const rest = value.slice(EXTENSION_CHILD_PREFIX.length);
  const separator = rest.indexOf(":");
  if (separator <= 0 || separator === rest.length - 1) return null;
  try {
    return {
      extensionId: decodeURIComponent(rest.slice(0, separator)),
      entityId: decodeURIComponent(rest.slice(separator + 1)),
    };
  } catch {
    return null;
  }
}

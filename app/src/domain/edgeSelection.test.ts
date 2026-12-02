import { describe, expect, it } from "vitest";
import {
  extensionChildSelectionId,
  parseExtensionChildSelectionId,
} from "./edgeSelection";

describe("extension child selection ids", () => {
  it("round-trips ids that contain separators", () => {
    const selectionId = extensionChildSelectionId("extension:1", "entity/2");
    expect(selectionId).toContain("extension-child:");
    expect(parseExtensionChildSelectionId(selectionId)).toEqual({
      extensionId: "extension:1",
      entityId: "entity/2",
    });
  });

  it("does not treat relationship ids as extension selections", () => {
    expect(parseExtensionChildSelectionId("connection-1")).toBeNull();
    expect(parseExtensionChildSelectionId(null)).toBeNull();
  });
});

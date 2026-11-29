import { isTauri } from "@tauri-apps/api/core";

export interface FileHandleLike {
  name: string;
  getFile(): Promise<File>;
  createWritable(): Promise<{
    write(data: string | Blob): Promise<void>;
    close(): Promise<void>;
  }>;
}

interface OpenFilePickerOptions {
  multiple?: boolean;
  types?: Array<{
    description: string;
    accept: Record<string, string[]>;
  }>;
  excludeAcceptAllOption?: boolean;
}

interface SaveFilePickerOptions {
  suggestedName?: string;
  types?: Array<{
    description: string;
    accept: Record<string, string[]>;
  }>;
}

interface PickerWindow extends Window {
  showOpenFilePicker?: (options?: OpenFilePickerOptions) => Promise<FileHandleLike[]>;
  showSaveFilePicker?: (options?: SaveFilePickerOptions) => Promise<FileHandleLike>;
}

const YAML_TYPES = [
  {
    description: "ERD Maker YAML document",
    accept: {
      "application/yaml": [".yaml", ".yml"],
      "text/yaml": [".yaml", ".yml"],
    },
  },
];

const THEME_TYPES = [
  {
    description: "ERD Maker theme",
    accept: {
      "application/json": [".json"],
    },
  },
];

function basename(path: string): string {
  const parts = path.split(/[\\/]/);
  return parts[parts.length - 1] || path;
}

function tauriHandle(path: string, text: string): FileHandleLike {
  return {
    name: basename(path),
    getFile: async () => new File([text], basename(path), { type: "application/yaml" }),
    createWritable: async () => ({
      write: async (data: string | Blob) => {
        const { writeTextFile } = await import("@tauri-apps/plugin-fs");
        const content = typeof data === "string" ? data : await data.text();
        await writeTextFile(path, content);
      },
      close: async () => {},
    }),
  };
}

async function pickTauriTextFile(
  filters: Array<{ name: string; extensions: string[] }>,
): Promise<{
  text: string;
  fileName: string;
  handle: FileHandleLike;
} | null> {
  const { open } = await import("@tauri-apps/plugin-dialog");
  const { readTextFile } = await import("@tauri-apps/plugin-fs");
  const selected = await open({ multiple: false, filters });
  if (!selected || Array.isArray(selected)) return null;
  const text = await readTextFile(selected);
  return { text, fileName: basename(selected), handle: tauriHandle(selected, text) };
}

async function pickTextFile(
  types: OpenFilePickerOptions["types"],
  accept: string,
  filters: Array<{ name: string; extensions: string[] }>,
): Promise<{
  text: string;
  fileName: string;
  handle: FileHandleLike;
} | null> {
  if (isTauri()) {
    return pickTauriTextFile(filters);
  }

  const pickerWindow = window as PickerWindow;
  if (pickerWindow.showOpenFilePicker) {
    try {
      const [handle] = await pickerWindow.showOpenFilePicker({
        multiple: false,
        types,
      });
      if (!handle) return null;
      const file = await handle.getFile();
      return { text: await file.text(), fileName: file.name, handle };
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return null;
      throw error;
    }
  }

  return openWithInput(accept);
}

export function openTextFile() {
  return pickTextFile(
    YAML_TYPES,
    ".yaml,.yml,.json,application/yaml,text/yaml",
    [{ name: "ERD Maker YAML", extensions: ["yaml", "yml"] }],
  );
}

export function openThemeFile() {
  return pickTextFile(
    THEME_TYPES,
    ".json,application/json",
    [{ name: "ERD Maker theme", extensions: ["json"] }],
  );
}

function openWithInput(
  accept: string,
): Promise<{
  text: string;
  fileName: string;
  handle: FileHandleLike;
} | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.style.display = "none";
    document.body.appendChild(input);

    let settled = false;
    const cleanup = () => {
      input.remove();
      window.removeEventListener("focus", onFocus);
    };
    const finish = (value: null) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(value);
    };
    const onFocus = () => {
      window.setTimeout(() => {
        if (!input.files?.length) finish(null);
      }, 350);
    };

    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      if (!file) {
        finish(null);
        return;
      }
      try {
        const text = await file.text();
        settled = true;
        cleanup();
        resolve({
          text,
          fileName: file.name,
          handle: {
            name: file.name,
            getFile: async () => file,
            createWritable: async () => {
              throw new Error("This browser cannot overwrite the selected file.");
            },
          },
        });
      } catch (error) {
        cleanup();
        reject(error);
      }
    });

    window.addEventListener("focus", onFocus);
    input.click();
  });
}

export async function saveTextFile(
  text: string,
  suggestedName: string,
  existingHandle?: FileHandleLike | null,
): Promise<{ fileName: string; handle: FileHandleLike | null } | null> {
  if (existingHandle) {
    const writable = await existingHandle.createWritable();
    await writable.write(text);
    await writable.close();
    return { fileName: existingHandle.name, handle: existingHandle };
  }

  if (isTauri()) {
    const { save } = await import("@tauri-apps/plugin-dialog");
    const { writeTextFile } = await import("@tauri-apps/plugin-fs");
    const path = await save({
      defaultPath: suggestedName,
      filters: [{ name: "ERD Maker YAML", extensions: ["yaml", "yml"] }],
    });
    if (!path) return null;
    await writeTextFile(path, text);
    return { fileName: basename(path), handle: tauriHandle(path, text) };
  }

  const pickerWindow = window as PickerWindow;
  if (pickerWindow.showSaveFilePicker) {
    try {
      const handle = await pickerWindow.showSaveFilePicker({
        suggestedName,
        types: YAML_TYPES,
      });
      const writable = await handle.createWritable();
      await writable.write(text);
      await writable.close();
      return { fileName: handle.name, handle };
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return null;
      throw error;
    }
  }

  await downloadTextFile(text, suggestedName);
  return { fileName: suggestedName, handle: null };
}

export function supportsFileSystemAccess(): boolean {
  const pickerWindow = window as PickerWindow;
  return isTauri() || Boolean(pickerWindow.showOpenFilePicker && pickerWindow.showSaveFilePicker);
}

export function sanitizeFileName(name: string): string {
  const trimmed = name.trim() || "diagram";
  const base = trimmed.replace(/\.(erd\.)?(yaml|yml|json)$/i, "");
  const safe = base.replace(/[^a-z0-9-_]+/gi, "-").replace(/^-+|-+$/g, "");
  return `${safe || "diagram"}.erd.yaml`;
}

export async function downloadTextFile(
  text: string,
  fileName: string,
  mime = "application/yaml;charset=utf-8",
): Promise<void> {
  if (isTauri()) {
    const { save } = await import("@tauri-apps/plugin-dialog");
    const { writeTextFile } = await import("@tauri-apps/plugin-fs");
    const extension = fileName.split(".").pop() || "txt";
    const path = await save({
      defaultPath: fileName,
      filters: [
        {
          name: mime.includes("json") ? "JSON file" : "Text file",
          extensions: [extension],
        },
      ],
    });
    if (!path) return;
    await writeTextFile(path, text);
    return;
  }

  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadJsonFile(text: string, fileName: string): Promise<void> {
  return downloadTextFile(text, fileName, "application/json;charset=utf-8");
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const binary = atob(dataUrl.split(",")[1] ?? "");
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

export async function downloadDataUrl(dataUrl: string, fileName: string): Promise<void> {
  if (isTauri()) {
    const { save } = await import("@tauri-apps/plugin-dialog");
    const { writeFile } = await import("@tauri-apps/plugin-fs");
    const path = await save({
      defaultPath: fileName,
      filters: [{ name: "PNG image", extensions: ["png"] }],
    });
    if (!path) return;
    await writeFile(path, dataUrlToBytes(dataUrl));
    return;
  }

  const anchor = document.createElement("a");
  anchor.href = dataUrl;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

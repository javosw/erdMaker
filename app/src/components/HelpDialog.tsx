import { Fragment } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { BookOpen, Info, Keyboard, X } from "lucide-react";
import type { HelpView } from "../store/useUiStore";
import { useUiStore } from "../store/useUiStore";
import {
  CANVAS_GESTURES,
  SHORTCUT_GROUPS,
  type ShortcutGroup,
} from "../lib/shortcuts";
import { GithubIcon } from "./GithubIcon";

const REPOSITORY_URL = "https://github.com/javosw/erdMaker";

const TECHNOLOGIES = [
  "React 18",
  "TypeScript",
  "Vite",
  "React Flow",
  "Zustand",
  "Immer",
  "Zod",
  "YAML",
  "CodeMirror 6",
  "Radix UI",
  "html-to-image",
  "Tauri 2",
];

const HELP_VIEWS: Array<{
  id: HelpView;
  label: string;
  title: string;
  description: string;
  icon: typeof BookOpen;
}> = [
  {
    id: "instructions",
    label: "User guide",
    title: "User guide",
    description: "A quick tour of the canvas, inspectors and documents.",
    icon: BookOpen,
  },
  {
    id: "shortcuts",
    label: "Shortcuts",
    title: "Keyboard shortcuts",
    description:
      "Ctrl means Control on Windows/Linux. Cmd is Command on macOS. Undo, delete, Escape and zoom are ignored while typing in a field.",
    icon: Keyboard,
  },
  {
    id: "about",
    label: "About",
    title: "About ERD Maker",
    description: "The editor at a glance, plus the stack it is built on.",
    icon: Info,
  },
];

function ShortcutKeys({ keys }: { keys: readonly string[] }) {
  return (
    <span className="shortcut-keys">
      {keys.map((key, index) => (
        <Fragment key={`${key}-${index}`}>
          {index > 0 && <span className="shortcut-plus">+</span>}
          <kbd>{key}</kbd>
        </Fragment>
      ))}
    </span>
  );
}

function ShortcutGroupView({ group }: { group: ShortcutGroup }) {
  return (
    <section className="shortcut-group">
      <h3>{group.title}</h3>
      <div className="shortcut-list">
        {group.items.map((item, index) => (
          <div className="shortcut-row" key={`${group.id}-${item.label}-${index}`}>
            <span>{item.label}</span>
            <ShortcutKeys keys={item.keys} />
          </div>
        ))}
      </div>
    </section>
  );
}

function InstructionsContent() {
  return (
    <div className="help-sections">
      <section className="help-section">
        <h3>Create</h3>
        <ul>
          <li>Double-click empty canvas to open the add menu.</li>
          <li>Choose an entity, a relationship or a label.</li>
          <li>Attributes are added from an entity or relationship inspector.</li>
        </ul>
      </section>
      <section className="help-section">
        <h3>Select and move</h3>
        <ul>
          <li>Click an element to select it. Double-click to open its inspector.</li>
          <li>Hold Ctrl/Cmd while clicking to add or remove elements.</li>
          <li>Drag empty canvas to pan. Ctrl/Cmd-drag to draw a selection box.</li>
          <li>Shift-drag moves the element together with its attribute cluster.</li>
        </ul>
      </section>
      <section className="help-section">
        <h3>Edit</h3>
        <ul>
          <li>The inspector edits names, keys, participation, cardinality and connections.</li>
          <li>Delete or Backspace removes the current selection.</li>
          <li>Undo and redo cover document changes, including drags and resizes.</li>
        </ul>
      </section>
      <section className="help-section">
        <h3>Connect</h3>
        <ul>
          <li>Drag from the border of a relationship to an entity, or the reverse.</li>
          <li>Valid targets light up while you drag a connection.</li>
          <li>Double-click a relationship-to-entity line to inspect or delete it.</li>
        </ul>
      </section>
      <section className="help-section">
        <h3>Documents and appearance</h3>
        <ul>
          <li>File saves and opens native <code>.erd.yaml</code> documents.</li>
          <li>The File menu exports PNG images and opens the YAML source.</li>
          <li>Theme switches app chrome and diagram styling independently.</li>
        </ul>
      </section>
    </div>
  );
}

function ShortcutsContent() {
  return (
    <div className="help-sections">
      {SHORTCUT_GROUPS.map((group) => (
        <ShortcutGroupView key={group.id} group={group} />
      ))}
      <ShortcutGroupView group={CANVAS_GESTURES} />
    </div>
  );
}

function AboutContent() {
  return (
    <div className="help-about">
      <section className="help-about-hero" aria-labelledby="about-product-title">
        <div className="help-about-identity">
          <span className="help-about-eyebrow">ERD diagram editor</span>
          <div className="help-about-lockup">
            <img
              className="help-about-mark"
              src="/icon.svg"
              alt=""
              aria-hidden="true"
            />
            <div>
              <h3 id="about-product-title">ERD Maker</h3>
              <span className="help-about-meta">Browser workspace</span>
            </div>
          </div>
        </div>
        <div className="help-about-copy">
          <p className="help-about-lede">
            A focused place to model entities, relationships and attributes.
            Work directly on the canvas, keep the document as YAML and export a
            clean PNG when you need one.
          </p>
          <p className="help-about-note">
            No account, no backend. Diagrams live in the YAML files you save.
          </p>
          <p className="help-about-source">
            You can find the source code at{" "}
            <a
              className="help-about-repo"
              href={REPOSITORY_URL}
              target="_blank"
              rel="noreferrer"
              title="Open the ERD Maker repository"
            >
              <GithubIcon size={14} />
              github.com/javosw/erdMaker
            </a>
            .
          </p>
        </div>
      </section>

      <div className="help-about-facts">
        <div className="help-about-fact">
          <span className="help-about-fact-label">Model</span>
          <strong>ERD notation</strong>
          <span>Entities, relationships and attributes on one canvas.</span>
        </div>
        <div className="help-about-fact">
          <span className="help-about-fact-label">Documents</span>
          <strong>Native YAML</strong>
          <span>Portable .erd.yaml files with no hidden state.</span>
        </div>
        <div className="help-about-fact">
          <span className="help-about-fact-label">Output</span>
          <strong>PNG + YAML</strong>
          <span>Whole diagram, selected elements or the source.</span>
        </div>
      </div>

      <section className="help-tech-section">
        <p className="help-tech-label">Built with</p>
        <div className="help-tech-list">
          {TECHNOLOGIES.map((technology) => (
            <span key={technology}>{technology}</span>
          ))}
        </div>
      </section>
    </div>
  );
}

export function HelpDialog() {
  const view = useUiStore((state) => state.helpView);
  const setView = useUiStore((state) => state.setHelpView);
  const active = HELP_VIEWS.find((item) => item.id === view) ?? HELP_VIEWS[0];

  return (
    <Dialog.Root open={view !== null} onOpenChange={(open) => !open && setView(null)}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content help-dialog">
          <div className="dialog-head">
            <div>
              <Dialog.Title className="dialog-title">{active.title}</Dialog.Title>
              <Dialog.Description className="dialog-description">
                {active.description}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button type="button" className="icon-button" aria-label="Close">
                <X size={18} />
              </button>
            </Dialog.Close>
          </div>
          <div className="help-tabs" role="tablist" aria-label="Help sections">
            {HELP_VIEWS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active.id === item.id}
                  className={`help-tab${active.id === item.id ? " is-active" : ""}`}
                  onClick={() => setView(item.id)}
                >
                  <Icon size={15} />
                  {item.label}
                </button>
              );
            })}
          </div>
          <div className="help-body" role="tabpanel">
            {active.id === "instructions" && <InstructionsContent />}
            {active.id === "shortcuts" && <ShortcutsContent />}
            {active.id === "about" && <AboutContent />}
          </div>
          <div className="dialog-actions">
            <div className="spacer" />
            <Dialog.Close asChild>
              <button type="button" className="button ghost">
                Close
              </button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

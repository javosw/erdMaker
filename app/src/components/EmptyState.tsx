import { REPOSITORY_URL } from "../lib/appConstants";

function GithubIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.385-1.333-1.756-1.333-1.756-1.087-.744.083-.729.083-.729 1.205.084 1.84 1.238 1.84 1.238 1.07 1.835 2.809 1.305 3.495.998.108-.776.418-1.305.762-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.468-2.38 1.236-3.22-.124-.303-.536-1.523.117-3.176 0 0 1.008-.322 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.552 3.297-1.23 3.297-1.23.655 1.653.243 2.873.12 3.176.77.84 1.235 1.91 1.235 3.22 0 4.61-2.805 5.625-5.475 5.92.43.372.815 1.102.815 2.222 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.572C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

export function EmptyState() {
  return (
    <div className="empty-state">
      <div className="empty-card">
        <h2>Welcome to ERD Maker</h2>
        <p className="empty-intro">
          ERD Maker is an open-source, local-first EER diagram editor. Right-click
          anywhere on the canvas to add an entity, a relationship or a label.
          Everything stays in your browser until you save a YAML document.
        </p>
        <p className="empty-hint">
          <strong>Tip:</strong> double-click an element to open its floating
          inspector. Hold Ctrl/Cmd while dragging to move its attribute cluster.
        </p>
        <p className="empty-repo">
          <span>The source code lives in the public repository:</span>
          <a
            className="empty-repo-link"
            href={REPOSITORY_URL}
            target="_blank"
            rel="noreferrer"
          >
            <GithubIcon />
            github.com/javosw/erdMaker
          </a>
        </p>
      </div>
    </div>
  );
}

import { REPOSITORY_URL } from "../lib/appConstants";
import { GithubIcon } from "./GithubIcon";

export function EmptyState() {
  return (
    <div className="empty-state">
      <div className="empty-card">
        <h2>Welcome to ERD Maker</h2>
        <p className="empty-intro">
          ERD Maker is an open-source, offline EER diagram editor. Double-click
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

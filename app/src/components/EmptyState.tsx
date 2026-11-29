interface EmptyStateProps {
  onAddEntity: () => void;
  onAddRelationship: () => void;
  onAddLabel: () => void;
}

export function EmptyState({ onAddEntity, onAddRelationship, onAddLabel }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <div className="empty-card">
        <span className="empty-kicker">Offline EER editor</span>
        <h2>Start a diagram</h2>
        <p>
          Create an entity, a relationship or a label. Everything stays in your browser until you
          save a YAML document.
        </p>
        <div className="empty-actions">
          <button type="button" className="button primary" onClick={onAddEntity}>
            + Entity
          </button>
          <button type="button" className="button secondary" onClick={onAddRelationship}>
            + Relationship
          </button>
          <button type="button" className="button ghost" onClick={onAddLabel}>
            + Label
          </button>
        </div>
        <p className="empty-hint">
          Tip: double-click an element to open its floating inspector. Hold Ctrl/Cmd while
          dragging to move its direct neighbors too.
        </p>
      </div>
    </div>
  );
}

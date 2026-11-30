export function EmptyState() {
  return (
    <div className="empty-state">
      <div className="empty-card">
        <span className="empty-kicker">Offline EER editor</span>
        <h2>Start a diagram</h2>
        <p>
          Right-click anywhere on the canvas to add an entity, a relationship or a
          label. Everything stays in your browser until you save a YAML document.
        </p>
        <p className="empty-hint">
          Tip: double-click an element to open its floating inspector. Hold Ctrl/Cmd
          while dragging to move its attribute cluster.
        </p>
      </div>
    </div>
  );
}

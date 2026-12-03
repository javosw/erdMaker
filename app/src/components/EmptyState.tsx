export function EmptyState() {
  return (
    <div className="empty-state">
      <section className="empty-card" aria-labelledby="welcome-title">
        <div className="empty-hero">
          <span className="empty-eyebrow">Blank canvas</span>
          <h2 id="welcome-title">Welcome to ERD Maker</h2>
          <p className="empty-intro">
            Double-click the canvas to add a shape, then connect entities,
            relationships and attributes as the model takes shape.
          </p>
        </div>

        <div className="empty-steps">
          <div className="empty-step">
            <span className="empty-step-number">01</span>
            <div>
              <strong>Add a shape</strong>
              <span>Double-click anywhere on the canvas.</span>
            </div>
          </div>
          <div className="empty-step">
            <span className="empty-step-number">02</span>
            <div>
              <strong>Open the inspector</strong>
              <span>Double-click a shape to edit its details.</span>
            </div>
          </div>
          <div className="empty-step">
            <span className="empty-step-number">03</span>
            <div>
              <strong>Connect the model</strong>
              <span>Drag from a shape border to another shape.</span>
            </div>
          </div>
        </div>

        <div className="empty-note">
          <span className="empty-file-badge">.erd.yaml</span>
          <p>
            Documents are plain YAML. Save one file and export a clean PNG
            whenever you need to share the diagram.
          </p>
        </div>
      </section>
    </div>
  );
}

export default function ReviewPanel({ englishSource, pendingRequest }) {
  if (!pendingRequest) {
    return (
      <div className="card empty-state">
        <p>Submit a language above to see the side-by-side review here.</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>Review: {pendingRequest.languageName} ({pendingRequest.languageCode})</h2>
      <div className="review-grid">
        <div>
          <h3>English source</h3>
          <pre>{englishSource ? JSON.stringify(englishSource, null, 2) : 'Loading...'}</pre>
        </div>
        <div>
          <h3>AI draft</h3>
          <pre className="placeholder">Wired up in the next phase.</pre>
        </div>
      </div>
      <div className="actions">
        <button disabled className="approve-btn">Approve (coming next)</button>
      </div>
    </div>
  );
}
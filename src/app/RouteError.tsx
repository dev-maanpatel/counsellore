/** Shown when a page fails to load or crashes. */
export function RouteError() {
  return (
    <main id="main" style={{ maxWidth: 560, margin: '0 auto', padding: '120px 24px', textAlign: 'center' }}>
      <h1 style={{ fontSize: 34, marginBottom: 12 }}>This page could not be shown</h1>
      <p className="muted" style={{ marginBottom: 24 }}>
        Check your connection and try again. If it keeps happening, start again from the home page.
      </p>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
          Try again
        </button>
        <a className="btn btn-ghost" href="/">
          Go to the home page
        </a>
      </div>
    </main>
  );
}

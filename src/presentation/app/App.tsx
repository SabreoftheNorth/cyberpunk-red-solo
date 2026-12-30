export function App() {
  return (
    <main className="bootstrap-screen">
      <section className="bootstrap-panel" aria-labelledby="application-title">
        <header className="bootstrap-header">
          <span className="bootstrap-eyebrow">CYBERPUNK RED</span>

          <span className="bootstrap-version">v0.1.0-dev.0</span>
        </header>

        <h1 id="application-title">Solo Companion</h1>

        <p className="bootstrap-subtitle">
          A local-first solo tabletop RPG companion.
        </p>

        <div className="bootstrap-divider" />

        <div className="bootstrap-status">
          <span className="bootstrap-status-indicator" aria-hidden="true" />

          <span>APPLICATION INITIALIZED</span>
        </div>

        <p className="bootstrap-description">
          The foundation of your journey through the Time of the Red.
        </p>

        <div className="mb-8 grid grid-cols-2 gap-3">
          <div className="border border-zinc-700 bg-zinc-900 p-3">
            <p className="font-mono text-[10px] tracking-widest text-zinc-400">
              DEVELOPMENT
            </p>

            <p className="mt-2 text-sm font-semibold text-emerald-400">
              TOOLING READY
            </p>
          </div>

          <div className="border border-zinc-700 bg-zinc-900 p-3">
            <p className="font-mono text-[10px] tracking-widest text-zinc-400">
              FOUNDATION
            </p>

            <p className="mt-2 text-sm font-semibold text-rose-400">
              PHASE 0.4.2
            </p>
          </div>
        </div>

        <footer className="bootstrap-footer">
          <span>PHASE 0.4.2</span>
          <span>DEVELOPMENT TOOLING</span>
        </footer>
      </section>
    </main>
  );
}

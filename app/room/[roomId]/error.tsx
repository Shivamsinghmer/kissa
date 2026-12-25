"use client";
export default function ErrorView({ reset }: { reset: () => void }) {
  return (
    <main className="kissa-studio">
      <section className="studio-composer">
        <div className="row">
          <p role="alert">Couldn’t display this room.</p>
          <button onClick={reset}>Retry</button>
          <a href="/">Back to Kissa</a>
        </div>
      </section>
    </main>
  );
}

"use client";
import styles from "../../../components/studio/room/room.module.css";
import { Wordmark } from "../../../components/ui/Wordmark";
export default function ErrorView({ reset }: { reset: () => void }) {
  return (
    <main className={styles.waiting}>
      <Wordmark />
      <section className={styles.message}>
        <div className={styles.line}>
          <p role="alert">Couldn’t display this room.</p>
          <button onClick={reset}>Retry</button>
          <a href="/">Back to Kissa</a>
        </div>
      </section>
    </main>
  );
}

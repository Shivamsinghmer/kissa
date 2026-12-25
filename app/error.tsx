"use client";
import { useApp } from "../components/i18n/AppProviders";
import styles from "../components/ui/entry.module.css";
export default function ErrorView({ reset }: { reset: () => void }) {
  const { t } = useApp();
  return (
    <main className={styles.entry}>
      <div className={styles.panel}>
        <p role="alert">{t.problem}</p>
        <button onClick={reset}>{t.retry}</button>
        <a href="/">{t.backHome}</a>
      </div>
    </main>
  );
}

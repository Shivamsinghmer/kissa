import styles from "../../../components/studio/room/room.module.css";
import { Wordmark } from "../../../components/ui/Wordmark";
export default function Loading() {
  return (
    <main className={styles.waiting}>
      <Wordmark />
      <p role="status">Opening the courtyard…</p>
    </main>
  );
}

import type { ReactNode } from "react";
import type { Story } from "../../lib/memories/types";
import styles from "./StoryCard.module.css";

export function StoryCard({ story, children }: { story: Story; children?: ReactNode }) {
  const date = story.createdAt.slice(0, 10);

  return (
    <article className={styles.card} aria-labelledby={`story-${story.id}`}>
      <header className={styles.meta}>
        <h3 id={`story-${story.id}`}>{story.isMine ? "Your story" : "A family story"}</h3>
        <time dateTime={story.createdAt}>{date}</time>
      </header>
      <p className={styles.original}>{story.text}</p>
      <p className={styles.language}>Original · {story.language.toUpperCase()}</p>
      {children}
    </article>
  );
}

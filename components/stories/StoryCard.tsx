import type { ReactNode } from "react";
import type { Story } from "../../lib/memories/types";
import type { MemoryMessages } from "../../lib/memories/messages";
import styles from "./StoryCard.module.css";

export function StoryCard({ story, children, messages, isNew }: {
  story: Story;
  children?: ReactNode;
  messages: MemoryMessages;
  isNew?: boolean;
}) {
  const date = story.createdAt.slice(0, 10);

  return (
    <article className={styles.card} aria-labelledby={`story-${story.id}`}>
      <header className={styles.meta}>
        <h3 id={`story-${story.id}`}>{story.isMine ? messages.yourStory : messages.familyStory}</h3>
        <time dateTime={story.createdAt}>{date}</time>
      </header>
      {isNew && <span data-new-memory>{messages.newBadge}</span>}
      <p className={styles.original} lang={story.language} dir="auto">{story.text}</p>
      <p className={styles.language}>{messages.original} · {story.language.toUpperCase()}</p>
      {children}
    </article>
  );
}

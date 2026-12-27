import type { ReactNode } from "react";
import type { Question } from "../../lib/memories/types";
import type { MemoryMessages } from "../../lib/memories/messages";
import { questionReplies } from "../../lib/memories/updates";
import styles from "./QuestionCard.module.css";

export function QuestionCard({ question, messages, renderCaptions, isNew, newReplyIds }: {
  question: Question;
  messages: MemoryMessages;
  renderCaptions: (original: Pick<Question, "text" | "language">) => ReactNode;
  isNew?: boolean;
  newReplyIds?: ReadonlySet<string>;
}) {
  const status = question.answer ? messages.answered : messages.openQuestion;
  const askedDate = question.createdAt.slice(0, 10);
  const replies = questionReplies(question);

  return (
    <article
      className={styles.card}
      aria-labelledby={`question-${question.id}`}
    >
      <div className={styles.heading}>
        <span
          className={`${styles.status} ${
            question.answer ? styles.answered : styles.open
          }`}
        >
          {status}
        </span>
        <time dateTime={question.createdAt}>{askedDate}</time>
      </div>
      {isNew && <span data-new-memory>{messages.newBadge}</span>}
      <h3 lang={question.language} dir="auto" id={`question-${question.id}`}>{question.text}</h3>
      {renderCaptions(question)}
      {replies.map((reply) => (
        <div key={reply.id} className={styles.answer}>
          <p lang={reply.language} dir="auto">{reply.text}</p>
          {newReplyIds?.has(reply.id) && <span data-new-memory>{messages.newBadge}</span>}
          <p className={styles.responseMeta}>
            {messages.answered} · {reply.createdAt.slice(0, 10)}
          </p>
          {renderCaptions(reply)}
        </div>
      ))}
    </article>
  );
}

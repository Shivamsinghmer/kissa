import type { Question } from "../../lib/memories/types";
import styles from "./QuestionCard.module.css";

export function QuestionCard({ question }: { question: Question }) {
  const status = question.answer ? "Answered" : "Open question";
  const askedDate = question.createdAt.slice(0, 10);
  const replies = question.answers ?? (question.answer ? [question.answer] : []);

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
      <h3 lang={question.language} dir="auto" id={`question-${question.id}`}>{question.text}</h3>
      {replies.map((reply) => (
        <div key={reply.id} className={styles.answer} aria-label="Answer">
          <p lang={reply.language} dir="auto">{reply.text}</p>
          <p className={styles.responseMeta}>
            Answered · {reply.createdAt.slice(0, 10)}
          </p>
        </div>
      ))}
    </article>
  );
}

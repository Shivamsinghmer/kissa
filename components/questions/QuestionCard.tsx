import type { Question } from "../../lib/memories/types";
import styles from "./QuestionCard.module.css";

export function QuestionCard({ question }: { question: Question }) {
  const status = question.answer ? "Answered" : "Open question";
  const askedDate = question.createdAt.slice(0, 10);
  const answeredDate = question.answer?.createdAt.slice(0, 10);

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
      <h3 id={`question-${question.id}`}>{question.text}</h3>
      {question.answer && (
        <div className={styles.answer} aria-label="Answer">
          <p>{question.answer.text}</p>
          <p className={styles.responseMeta}>
            Answered · {answeredDate}
          </p>
        </div>
      )}
    </article>
  );
}

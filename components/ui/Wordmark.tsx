import Image from "next/image";
import styles from "./wordmark.module.css";

export function Wordmark() {
  return (
    <span className={styles.wordmark} dir="ltr">
      <Image src="/kissa.svg" alt="" width={40} height={40} unoptimized />
      kissa
    </span>
  );
}

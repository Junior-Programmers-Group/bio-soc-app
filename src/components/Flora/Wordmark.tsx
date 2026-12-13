import styles from "./Wordmark.module.css";

interface Props {
  /** The small line under FLORA. */
  subtitle?: string;
  /** "sm" is for the phone headers. */
  size?: "md" | "sm" | "lg";
}

/**
 * The FLORA lettering of the logo: a large bold FLORA with a small line under it.
 * It takes the colour of the text around it, so it works on light and dark headers.
 */
export default function Wordmark({ subtitle = "NDDU Botanical Repository", size = "md" }: Props) {
  return (
    <span className={`${styles.mark} ${size === "sm" ? styles.sm : size === "lg" ? styles.lg : ""}`}>
      <b className={styles.name}>FLORA</b>
      <span className={styles.sub}>{subtitle}</span>
    </span>
  );
}

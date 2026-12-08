import useRetryingSrc from "../../hooks/useRetryingSrc";
import styles from "./PlantPhoto.module.css";

interface Props {
  src?: string;
  alt: string;
  /** Width of one stripe in the no-photo placeholder, in px. */
  stripe?: number;
  /** Show the "specimen photo" label on the placeholder. */
  label?: boolean;
  /** Font size of that label, in px. */
  labelSize?: number;
}

/**
 * Fills its parent: the photo, or the striped placeholder when the plant has
 * none or the photo fails to load.
 */
export default function PlantPhoto({ src, alt, stripe = 10, label = false, labelSize = 11 }: Props) {
  const photo = useRetryingSrc(src ?? "");

  if (src && !photo.failed) {
    return (
      <img
        src={photo.src}
        alt={alt}
        className={styles.img}
        loading="lazy"
        decoding="async"
        onError={photo.retry}
      />
    );
  }
  return (
    <div
      className={styles.stripes}
      style={{ ["--stripe" as string]: `${stripe}px`, fontSize: labelSize }}
      role="img"
      aria-label={`${alt} (no photo yet)`}
    >
      {label && "specimen photo"}
    </div>
  );
}

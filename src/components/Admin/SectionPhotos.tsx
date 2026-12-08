import { useRef } from "react";
import { MAX_SECTION_PHOTOS } from "../../types/records";
import type { FormPhoto } from "./plantForm";
import styles from "./PlantModal.module.css";

interface Props {
  /** Section name, e.g. "Ecology". */
  title: string;
  photos: FormPhoto[];
  onAdd: (files: File[]) => void;
  onRemove: (index: number) => void;
}

/** The optional photos of one description section. */
export default function SectionPhotos({ title, photos, onAdd, onRemove }: Props) {
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className={styles.sectionPhotos}>
      {photos.map((photo, i) => (
        <div key={photo.url} className={styles.thumb}>
          <img src={photo.url} alt={`${title} photo ${i + 1}`} />
          <button type="button" onClick={() => onRemove(i)} aria-label={`Remove ${title} photo ${i + 1}`}>
            <i className="bi bi-x"></i>
          </button>
        </div>
      ))}
      {photos.length < MAX_SECTION_PHOTOS && (
        <button type="button" className={styles.more} onClick={() => input.current?.click()}>
          <i className="bi bi-image"></i>
          {photos.length ? "Add more" : `Add photos (optional, up to ${MAX_SECTION_PHOTOS})`}
        </button>
      )}
      <input
        ref={input}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        aria-label={`${title} photo files`}
        className={styles.fileInput}
        onChange={(e) => {
          onAdd(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
        tabIndex={-1}
      />
    </div>
  );
}

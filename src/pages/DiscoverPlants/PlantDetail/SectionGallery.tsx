import { useState } from "react";
import type { SectionPhoto } from "../../../types/records";
import PhotoViewer from "./PhotoViewer";
import useRetryingSrc from "../../../hooks/useRetryingSrc";
import styles from "./SectionGallery.module.css";

/** One photo in the row layout: its share of the row follows its own shape. */
function Thumb({ url, alt, onOpen }: { url: string; alt: string; onOpen: () => void }) {
  const { src, retry } = useRetryingSrc(url);
  const [ratio, setRatio] = useState(4 / 3); // until the real size is known

  return (
    <button
      type="button"
      className={styles.thumb}
      style={{ "--ratio": ratio } as React.CSSProperties}
      onClick={onOpen}
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={retry}
        onLoad={(e) => {
          const { naturalWidth, naturalHeight } = e.currentTarget;
          if (naturalWidth && naturalHeight) setRatio(naturalWidth / naturalHeight);
        }}
      />
    </button>
  );
}

/** The photos of one description section. Choosing one opens the viewer. */
export default function SectionGallery({ photos, label }: { photos: SectionPhoto[]; label: string }) {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <div className={styles.gallery}>
      {photos.map((photo, i) => (
        <Thumb key={photo.name} url={photo.url} alt={`${label}, photo ${i + 1}`} onOpen={() => setOpen(i)} />
      ))}
      {open !== null && (
        <PhotoViewer photos={photos} label={label} index={open} onChange={setOpen} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}

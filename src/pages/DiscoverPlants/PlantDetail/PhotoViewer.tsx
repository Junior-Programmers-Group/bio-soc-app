import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { SectionPhoto } from "../../../types/records";
import useRetryingSrc from "../../../hooks/useRetryingSrc";
import styles from "./PhotoViewer.module.css";

const MAX_ZOOM = 4;
const STEP = 0.5;
const clamp = (zoom: number) => Math.min(MAX_ZOOM, Math.max(1, zoom));

/** The picture itself. Zoomed, it is larger than the stage, which then scrolls. */
function Picture({ url, alt, zoom, onToggle }: { url: string; alt: string; zoom: number; onToggle: () => void }) {
  const { src, retry } = useRetryingSrc(url);
  const [fitWidth, setFitWidth] = useState(0); // width on screen at 100%
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const image = useRef<HTMLImageElement>(null);

  return (
    <img
      ref={image}
      src={src}
      alt={alt}
      draggable={false}
      onError={retry}
      className={zoom > 1 ? styles.zoomed : styles.fitted}
      style={zoom > 1 && fitWidth ? { width: fitWidth * zoom } : undefined}
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, y: e.clientY, moved: false };
        // touch screens scroll the stage themselves
        if (e.pointerType === "mouse") e.currentTarget.setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={(e) => {
        const from = drag.current;
        const stage = image.current?.parentElement;
        if (!from || !stage || e.pointerType !== "mouse") return;
        const dx = e.clientX - from.x;
        const dy = e.clientY - from.y;
        if (!from.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
        stage.scrollLeft -= dx;
        stage.scrollTop -= dy;
        drag.current = { x: e.clientX, y: e.clientY, moved: true };
      }}
      onClick={() => {
        // the end of a drag is not a click
        if (drag.current?.moved) return;
        if (zoom === 1) setFitWidth(image.current?.clientWidth ?? 0);
        onToggle();
      }}
      onLoad={(e) => zoom === 1 && setFitWidth(e.currentTarget.clientWidth)}
    />
  );
}

interface Props {
  photos: SectionPhoto[];
  label: string;
  index: number;
  onChange: (index: number) => void;
  onClose: () => void;
}

/** Full-screen view of a photo: zoom with the buttons, wheel or a click; drag to move. */
export default function PhotoViewer({ photos, label, index, onChange, onClose }: Props) {
  const [zoom, setZoom] = useState(1);
  const closeButton = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const many = photos.length > 1;

  const show = useCallback(
    (next: number) => {
      setZoom(1);
      onChange((next + photos.length) % photos.length);
    },
    [onChange, photos.length]
  );

  // keep the page still behind the viewer and give focus back afterwards
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      before?.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && many) show(index - 1);
      if (e.key === "ArrowRight" && many) show(index + 1);
      if (e.key === "+" || e.key === "=") setZoom((z) => clamp(z + STEP));
      if (e.key === "-") setZoom((z) => clamp(z - STEP));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, many, onClose, show]);

  // not React's onWheel: that one cannot stop the page from scrolling
  useEffect(() => {
    const element = stage.current;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setZoom((z) => clamp(z + (e.deltaY < 0 ? STEP : -STEP)));
    };
    element?.addEventListener("wheel", onWheel, { passive: false });
    return () => element?.removeEventListener("wheel", onWheel);
  }, []);

  const photo = photos[index];
  const alt = `${label}, photo ${index + 1}, full view`;

  return createPortal(
    <div className={styles.viewer} role="dialog" aria-modal="true" aria-label={label}>
      <div className={styles.bar}>
        <span className={styles.count}>{many ? `${index + 1} / ${photos.length}` : ""}</span>
        <button type="button" onClick={() => setZoom((z) => clamp(z - STEP))} disabled={zoom === 1} aria-label="Zoom out">
          <i className="bi bi-zoom-out"></i>
        </button>
        <span className={styles.level}>{Math.round(zoom * 100)}%</span>
        <button type="button" onClick={() => setZoom((z) => clamp(z + STEP))} disabled={zoom === MAX_ZOOM} aria-label="Zoom in">
          <i className="bi bi-zoom-in"></i>
        </button>
        <button ref={closeButton} type="button" onClick={onClose} aria-label="Close">
          <i className="bi bi-x-lg"></i>
        </button>
      </div>

      <div ref={stage} className={styles.stage} onClick={(e) => e.target === e.currentTarget && onClose()}>
        <Picture key={photo.name} url={photo.url} alt={alt} zoom={zoom} onToggle={() => setZoom(zoom > 1 ? 1 : 2)} />
      </div>

      {many && (
        <>
          <button type="button" className={styles.prev} onClick={() => show(index - 1)} aria-label="Previous photo">
            <i className="bi bi-chevron-left"></i>
          </button>
          <button type="button" className={styles.next} onClick={() => show(index + 1)} aria-label="Next photo">
            <i className="bi bi-chevron-right"></i>
          </button>
        </>
      )}
    </div>,
    document.body
  );
}

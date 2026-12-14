/**
 * Fills the phone screen with the camera picture. The video keeps its own shape and
 * full width, because the scanner reads frames using that size; it is only enlarged
 * on screen, by the `--cover` factor the stylesheet applies.
 */
export function watchCover(container: HTMLElement): () => void {
  const fill = () => {
    const video = container.querySelector("video");
    if (!video?.videoWidth || !video.videoHeight) return;
    const height = (container.clientWidth * video.videoHeight) / video.videoWidth;
    video.style.setProperty("--cover", String(Math.max(1, container.clientHeight / height)));
  };
  // media events do not bubble, so they are caught on the way down; "resize" is a turned camera
  const events = ["loadedmetadata", "resize"];
  events.forEach((name) => container.addEventListener(name, fill, true));
  window.addEventListener("resize", fill);
  fill();
  return () => {
    events.forEach((name) => container.removeEventListener(name, fill, true));
    window.removeEventListener("resize", fill);
  };
}

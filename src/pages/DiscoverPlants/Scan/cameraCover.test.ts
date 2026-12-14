import { afterEach, describe, expect, it } from "vitest";
import { watchCover } from "./cameraCover";

/** A camera box of the given size holding a video of the given natural size. */
const camera = (box: [number, number], picture: [number, number]) => {
  const container = document.createElement("div");
  const video = document.createElement("video");
  Object.defineProperties(container, { clientWidth: { get: () => box[0] }, clientHeight: { get: () => box[1] } });
  Object.defineProperties(video, { videoWidth: { get: () => picture[0] }, videoHeight: { get: () => picture[1] } });
  container.append(video);
  document.body.append(container);
  return { container, video, scale: () => Number(video.style.getPropertyValue("--cover")) };
};
const started = (video: HTMLVideoElement) => video.dispatchEvent(new Event("loadedmetadata"));

describe("watchCover", () => {
  afterEach(() => document.body.replaceChildren());

  it("says how much to enlarge a full-width video to fill a tall screen", () => {
    const { container, video, scale } = camera([390, 780], [480, 640]);
    watchCover(container);
    started(video);
    // 390 wide is 520 tall, and 780 is needed
    expect(scale()).toBeCloseTo(1.5);
  });

  it("never shrinks a video that already covers the box", () => {
    const { container, video, scale } = camera([390, 400], [480, 640]);
    watchCover(container);
    started(video);
    expect(scale()).toBe(1);
  });

  it("recalculates when the screen changes, and stops when told", () => {
    const box: [number, number] = [390, 520];
    const { container, video, scale } = camera(box, [480, 640]);
    const stop = watchCover(container);
    started(video);
    box[1] = 1040;
    window.dispatchEvent(new Event("resize"));
    expect(scale()).toBeCloseTo(2);
    stop();
    box[1] = 520;
    window.dispatchEvent(new Event("resize"));
    expect(scale()).toBeCloseTo(2);
  });
});

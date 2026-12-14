import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchLinkPreview } from "./linkPreview";

const answer = (data: unknown, status = 200) => {
  const fetch = vi.fn(async () => new Response(JSON.stringify({ data }), { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
};

describe("fetchLinkPreview", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("reads the title, summary and thumbnail", async () => {
    const fetch = answer({ title: " Profile ", description: "About it", metadata: { "og:image": "https://x.org/a.jpg" } });
    await expect(fetchLinkPreview("https://x.org/p")).resolves.toEqual({
      title: "Profile",
      description: "About it",
      image: "https://x.org/a.jpg",
    });
    expect(fetch).toHaveBeenCalledWith("https://r.jina.ai/https://x.org/p", expect.objectContaining({ headers: { Accept: "application/json" } }));
  });

  it("uses the social summary when there is no plain one, and leaves out what is missing", async () => {
    answer({ title: "P", description: "", metadata: { "og:description": "Social", "og:image": ["data:x"] } });
    await expect(fetchLinkPreview("https://x.org")).resolves.toEqual({ title: "P", description: "Social", image: "" });
  });

  it("takes the first sentence and photo of a page that has no summary or thumbnail of its own", async () => {
    const content = [
      "Philippine Flora, Trees in the Philippines, Acacia, Filipino Building Materials, Philippine Crafts, architecture",
      "![Image 1](http://x.org/uploads/akasya.jpg)",
      "Ang **akásya** ay isang uri ng [punò](https://x.org/puno) na nabubúhay sa pook tropiko at maiinit na lugar.",
    ].join("\n\n");
    answer({ title: "akásya", description: "", content, metadata: {} });
    await expect(fetchLinkPreview("https://x.org")).resolves.toEqual({
      title: "akásya",
      description: "Ang akásya ay isang uri ng punò na nabubúhay sa pook tropiko at maiinit na lugar.",
      image: "https://x.org/uploads/akasya.jpg",
    });
  });

  const banner = "https://x.org/files/banner.png";
  const metadata = { "og:image": "", "og:image:secure_url": banner };

  it("takes a photo the page only links to, ahead of the site's spare banner", async () => {
    const photo = "https://x.org/files/Narra%20IMG_1.jpg?itok=35X_P";
    answer({ title: "Narra", description: "About it", metadata, content: `[](${photo})\n\n## NARRA` });
    await expect(fetchLinkPreview("https://x.org")).resolves.toMatchObject({ image: photo });
  });

  it("uses the spare banner when the page has no photo", async () => {
    answer({ title: "Narra", description: "About it", metadata, content: "[Menu](https://x.org/menu)" });
    await expect(fetchLinkPreview("https://x.org")).resolves.toMatchObject({ image: banner });
  });

  it("says so when the site blocks the service", async () => {
    answer({ title: "Just a moment...", warning: "Target URL returned error 403", metadata: {} });
    await expect(fetchLinkPreview("https://x.org")).rejects.toThrow(/Could not fetch/);
  });

  it("says so when there have been too many requests", async () => {
    answer(null, 429);
    await expect(fetchLinkPreview("https://x.org")).rejects.toThrow(/Wait a minute/);
  });

  it("says so when the service cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("offline"))));
    await expect(fetchLinkPreview("https://x.org")).rejects.toThrow(/Could not fetch/);
  });
});

import { describe, expect, it } from "vitest";
import { logoUrl, siteName, sourcesOf } from "./sources";

describe("sourcesOf", () => {
  it("ignores stored values of the wrong shape", () => {
    expect(sourcesOf(null)).toEqual({});
    expect(sourcesOf("x")).toEqual({});
    expect(sourcesOf({ uses: "x", ecology: [null, { url: "https://a.org" }], junk: [{ title: "t" }] })).toEqual({});
  });

  it("trims, and leaves out an empty link", () => {
    expect(sourcesOf({ overview: [{ title: " Flora ", url: " " }] })).toEqual({ overview: [{ title: "Flora" }] });
  });
});

describe("siteName", () => {
  it("is the host of a web link, without www", () => {
    expect(siteName({ title: "t", url: "https://www.worldagroforestry.org/x" })).toBe("worldagroforestry.org");
  });

  it("is null without a web link", () => {
    expect(siteName({ title: "t", url: "javascript:alert(1)" })).toBeNull();
    expect(siteName({ title: "t" })).toBeNull();
  });
});

describe("preview details", () => {
  it("keeps a short summary and a secure thumbnail", () => {
    const uses = [{ title: "t", url: "https://x.org", description: ` ${"a".repeat(300)} `, image: "https://x.org/a.jpg" }];
    const [saved] = sourcesOf({ uses }).uses!;
    expect(saved.description).toHaveLength(200);
    expect(saved.image).toBe("https://x.org/a.jpg");
  });

  it("drops a thumbnail that is not https", () => {
    for (const image of ["http://x.org/a.jpg", "javascript:alert(1)", "data:image/png;base64,AA"]) {
      expect(sourcesOf({ uses: [{ title: "t", image }] }).uses![0]).toEqual({ title: "t" });
    }
  });

  it("asks for the site icon only for web links", () => {
    expect(logoUrl({ title: "t", url: "https://www.x.org/a?q=1" })).toBe("https://www.google.com/s2/favicons?domain=x.org&sz=64");
    expect(logoUrl({ title: "t" })).toBeNull();
  });
});

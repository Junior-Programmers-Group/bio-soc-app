import { describe, expect, it } from "vitest";
import { blocksOf, toggleInline, toggleList } from "./richText";

/** Text with the selection marked by [ ]. */
const run = (marked: string, edit: (t: string, s: number, e: number) => { text: string; start: number; end: number }) => {
  const start = marked.indexOf("[");
  const end = marked.indexOf("]") - 1;
  const done = edit(marked.replace("[", "").replace("]", ""), start, end);
  return `${done.text.slice(0, done.start)}[${done.text.slice(done.start, done.end)}]${done.text.slice(done.end)}`;
};
const bold = (marked: string) => run(marked, (t, s, e) => toggleInline(t, s, e, "**"));
const italic = (marked: string) => run(marked, (t, s, e) => toggleInline(t, s, e, "*"));
const bullets = (marked: string) => run(marked, (t, s, e) => toggleList(t, s, e, "bullet"));
const numbers = (marked: string) => run(marked, (t, s, e) => toggleList(t, s, e, "number"));

describe("toggleInline", () => {
  it("wraps and unwraps the selection", () => {
    expect(bold("a [big] tree")).toBe("a **[big]** tree");
    expect(bold("a **[big]** tree")).toBe("a [big] tree");
    expect(bold("a [**big**] tree")).toBe("a [big] tree");
  });

  it("keeps spaces outside the markers", () => {
    expect(italic("see[ Samanea saman ]here")).toBe("see *[Samanea saman]* here");
  });

  it("mixes bold and italic", () => {
    expect(italic("**[big]**")).toBe("***[big]***");
    expect(bold("***[big]***")).toBe("*[big]*");
    expect(italic("***[big]***")).toBe("**[big]**");
  });

  it("leaves the cursor between new markers when nothing is selected", () => {
    expect(bold("a [] tree")).toBe("a **[]** tree");
  });

  it("formats each line, leaving list marks alone", () => {
    expect(bold("[- one\n- two]")).toBe("[- **one**\n- **two**]");
  });
});

describe("toggleList", () => {
  it("adds and removes bullets on every selected line", () => {
    expect(bullets("o[ne\ntw]o")).toBe("[- one\n- two]");
    expect(bullets("[- one\n- two]")).toBe("[one\ntwo]");
  });

  it("numbers the lines, replacing bullets", () => {
    expect(numbers("[- one\n\n- two]")).toBe("[1. one\n\n2. two]");
  });

  it("starts a list on an empty line", () => {
    expect(bullets("a\n[]")).toBe("a\n- []");
  });
});

describe("blocksOf", () => {
  it("splits paragraphs and lists", () => {
    expect(blocksOf("Intro\nsecond line\n\n- a\n• b\n3. c\n4. d\nEnd")).toEqual([
      { kind: "text", lines: ["Intro", "second line"] },
      { kind: "bullet", lines: ["a", "b"] },
      { kind: "number", lines: ["c", "d"], start: 3 },
      { kind: "text", lines: ["End"] },
    ]);
  });

  it("does not take a year or a minus sign for a list", () => {
    expect(blocksOf("1916. Described.\n-5 degrees")).toEqual([{ kind: "text", lines: ["1916. Described.", "-5 degrees"] }]);
  });
});

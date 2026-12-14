import { describe, expect, it } from "vitest";
import { blocksOf, docFromMarkup, markupFromDoc, type DocNode } from "./richText";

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

const text = (value: string, ...marks: string[]): DocNode => ({
  type: "text",
  text: value,
  ...(marks.length && { marks: marks.map((type) => ({ type })) }),
});
const paragraph = (...content: DocNode[]): DocNode => ({ type: "paragraph", ...(content.length && { content }) });
const doc = (...content: DocNode[]): DocNode => ({ type: "doc", content });
const item = (...content: DocNode[]): DocNode => ({ type: "listItem", content: [paragraph(...content)] });

describe("docFromMarkup", () => {
  it("turns markers into marks, breaks and lists", () => {
    expect(docFromMarkup("**narra** is\n*here*\n\n- a\n\n3. b")).toEqual(
      doc(
        paragraph(text("narra", "bold"), text(" is"), { type: "hardBreak" }, text("here", "italic")),
        { type: "bulletList", content: [item(text("a"))] },
        { type: "orderedList", attrs: { start: 3 }, content: [item(text("b"))] }
      )
    );
  });

  it("gives an empty paragraph for no text", () => {
    expect(docFromMarkup("")).toEqual(doc(paragraph()));
  });
});

describe("markupFromDoc", () => {
  it.each([
    "***Pterocarpus indicus* Willd. (1802)** (known as **narra** or **asana**)",
    "**a *b* c** and *d **e** f*",
    "***all*** 5 * 3 * 2",
    "One\ntwo\n\nThree",
    "- *a*\n- b\n\n3. c\n4. d",
  ])("gives back %j unchanged", (markup) => {
    expect(markupFromDoc(docFromMarkup(markup))).toBe(markup);
  });

  it("keeps spaces outside the markers", () => {
    expect(markupFromDoc(doc(paragraph(text("a"), text(" big ", "bold"), text("tree"))))).toBe("a **big** tree");
  });

  it("drops empty paragraphs and flattens a list inside a list", () => {
    const nested = { type: "listItem", content: [paragraph(text("a")), { type: "bulletList", content: [item(text("b"))] }] };
    expect(markupFromDoc(doc(paragraph(), { type: "bulletList", content: [nested] }, paragraph()))).toBe("- a\n- b");
  });
});

import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import RichText from "./RichText";

const html = (text: string, tail?: string) => render(<RichText text={text} tail={tail} />).container.firstElementChild!.innerHTML;

describe("RichText", () => {
  afterEach(cleanup);

  it("shows bold, italic and both", () => {
    expect(html("**Big** *Samanea saman* ***tree***")).toBe(
      "<p><strong>Big</strong> <em>Samanea saman</em> <strong><em>tree</em></strong></p>"
    );
    expect(html("**a *b* c** and *d **e** f*")).toBe(
      "<p><strong>a <em>b</em> c</strong> and <em>d <strong>e</strong> f</em></p>"
    );
  });

  it("leaves stray asterisks alone", () => {
    expect(html("5 * 3 * 2 and **open")).toBe("<p>5 * 3 * 2 and **open</p>");
  });

  it("shows paragraphs, line breaks and lists", () => {
    expect(html("One\ntwo\n\n- *a*\n- b\n\n3. c")).toBe('<p>One<br>two</p><ul><li><em>a</em></li><li>b</li></ul><ol start="3"><li>c</li></ol>');
  });

  it("never turns typed tags into elements", () => {
    expect(html("<img src=x onerror=alert(1)>")).toBe("<p>&lt;img src=x onerror=alert(1)&gt;</p>");
  });

  it("puts the tail at the end of the last paragraph or list item", () => {
    expect(html("One", "[s]")).toBe("<p>One[s]</p>");
    expect(html("- a\n- b", "[s]")).toBe("<ul><li>a</li><li>b[s]</li></ul>");
    cleanup();
    expect(html("", "[s]")).toBe("<p>[s]</p>");
  });
});

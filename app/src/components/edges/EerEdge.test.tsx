import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CardinalityGlyph } from "./EerEdge";

function count(markup: string, tag: "circle" | "line") {
  return markup.match(new RegExp(`<${tag}[\\s>]`, "g"))?.length ?? 0;
}

function render(min: "zero" | "one" | "", max: "one" | "many" | "") {
  return renderToStaticMarkup(
    <CardinalityGlyph min={min} max={max} strokeWidth={2} />,
  );
}

describe("cardinality glyph", () => {
  it("draws only a circle for minimum zero", () => {
    const markup = render("zero", "");
    expect(count(markup, "circle")).toBe(1);
    expect(count(markup, "line")).toBe(0);
  });

  it("draws a circle and one bar for zero-to-one", () => {
    const markup = render("zero", "one");
    expect(count(markup, "circle")).toBe(1);
    expect(count(markup, "line")).toBe(1);
  });

  it("draws a circle and a crow's foot for zero-to-many", () => {
    const markup = render("zero", "many");
    expect(count(markup, "circle")).toBe(1);
    expect(count(markup, "line")).toBe(3);
  });

  it("draws a minimum bar plus a crow's foot for one-to-many", () => {
    const markup = render("one", "many");
    expect(count(markup, "circle")).toBe(0);
    expect(count(markup, "line")).toBe(4);
  });

  it("draws two bars for one-to-one", () => {
    const markup = render("one", "one");
    expect(count(markup, "circle")).toBe(0);
    expect(count(markup, "line")).toBe(2);
  });
});

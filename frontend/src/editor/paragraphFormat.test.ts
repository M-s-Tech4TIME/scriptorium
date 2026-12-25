import {
  Editor,
  generateHTML,
  generateJSON,
  type JSONContent,
} from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { describe, expect, it } from "vitest";

import {
  ADDED_SPACE_AFTER_REM,
  ADDED_SPACE_BEFORE_REM,
  DEFAULT_LINE_AT_LEAST_REM,
  DEFAULT_LINE_EXACT_REM,
  DEFAULT_LINE_MULTIPLE,
  DEFAULT_SPECIAL_INDENT_REM,
  LINE_SPACING_ATTRS,
  LINE_SPACING_PRESETS,
  PARAGRAPH_FORMAT_ATTRS,
  PARAGRAPH_FORMAT_CLASS_TABLE,
  PARAGRAPH_FORMAT_SPECS,
  PARAGRAPH_INDENT_STEP,
  adjustIndentStart,
  canonicalizeParagraphFormat,
  formatValueText,
  hasExplicitPositiveSpacing,
  isValidParagraphFormatValue,
  paragraphFormatAttrFromElement,
  paragraphFormatClass,
  specialIndentKindOf,
  specialIndentValue,
} from "./paragraphFormat";
import {
  ParagraphFormatExtension,
  selectedParagraphBlocks,
} from "./paragraphFormatExtension";
import { canonicalizeTextAlign } from "./textAlign";
import { TextAlignExtension } from "./textAlignExtension";

function paragraph(text: string, attrs?: Record<string, unknown>): JSONContent {
  return {
    type: "paragraph",
    ...(attrs ? { attrs } : {}),
    content: [{ type: "text", text }],
  };
}

function heading(text: string, attrs?: Record<string, unknown>): JSONContent {
  return {
    type: "heading",
    attrs: { level: 2, ...attrs },
    content: [{ type: "text", text }],
  };
}

function doc(...content: JSONContent[]): JSONContent {
  return { type: "doc", content };
}

function canonicalContent(json: unknown) {
  return (
    (
      canonicalizeTextAlign(canonicalizeParagraphFormat(json)) as {
        content?: Array<{ attrs?: Record<string, unknown> }>;
      }
    ).content ?? []
  );
}

describe("paragraph formatting model", () => {
  it("declares the approved constants and bounded attribute grids", () => {
    expect(PARAGRAPH_FORMAT_ATTRS).toEqual([
      "indentStart",
      "indentEnd",
      "textIndent",
      "spaceBefore",
      "spaceAfter",
      "lineHeight",
      "lineHeightAtLeast",
      "lineHeightExact",
    ]);
    expect(LINE_SPACING_ATTRS).toEqual([
      "lineHeight",
      "lineHeightAtLeast",
      "lineHeightExact",
    ]);
    expect(PARAGRAPH_INDENT_STEP).toBe(0.5);
    expect(ADDED_SPACE_BEFORE_REM).toBe(1);
    expect(ADDED_SPACE_AFTER_REM).toBe(1);
    expect(DEFAULT_SPECIAL_INDENT_REM).toBe(0.5);
    expect(DEFAULT_LINE_AT_LEAST_REM).toBe(1.5);
    expect(DEFAULT_LINE_EXACT_REM).toBe(1.5);
    expect(DEFAULT_LINE_MULTIPLE).toBe(1);
    expect(LINE_SPACING_PRESETS).toEqual([1, 1.15, 1.5, 2, 2.5, 3]);
    expect(PARAGRAPH_FORMAT_SPECS).toEqual({
      indentStart: { min: 0, max: 6, step: 0.25, omitZero: true },
      indentEnd: { min: 0, max: 6, step: 0.25, omitZero: true },
      textIndent: { min: -4, max: 4, step: 0.25, omitZero: true },
      spaceBefore: { min: 0, max: 4, step: 0.25, omitZero: false },
      spaceAfter: { min: 0, max: 4, step: 0.25, omitZero: false },
      lineHeight: { min: 1, max: 3, step: 0.05, omitZero: false },
      lineHeightAtLeast: { min: 0.25, max: 4, step: 0.25, omitZero: false },
      lineHeightExact: { min: 0.25, max: 4, step: 0.25, omitZero: false },
    });
  });

  it("builds exactly 187 unique class tokens matching the backend grid", () => {
    expect(PARAGRAPH_FORMAT_CLASS_TABLE.size).toBe(187);
    const counts: Record<string, number> = {};
    for (const { attr } of PARAGRAPH_FORMAT_CLASS_TABLE.values()) {
      counts[attr] = (counts[attr] ?? 0) + 1;
    }
    expect(counts).toEqual({
      indentStart: 24,
      indentEnd: 24,
      textIndent: 32,
      spaceBefore: 17,
      spaceAfter: 17,
      lineHeight: 41,
      lineHeightAtLeast: 16,
      lineHeightExact: 16,
    });
    expect(PARAGRAPH_FORMAT_CLASS_TABLE.get("sd-indent-start-1p25")).toEqual({
      attr: "indentStart",
      value: 1.25,
    });
    expect(PARAGRAPH_FORMAT_CLASS_TABLE.get("sd-text-indent-h0p75")).toEqual({
      attr: "textIndent",
      value: -0.75,
    });
    expect(PARAGRAPH_FORMAT_CLASS_TABLE.get("sd-space-after-0")).toEqual({
      attr: "spaceAfter",
      value: 0,
    });
    expect(PARAGRAPH_FORMAT_CLASS_TABLE.get("sd-line-height-1p15")).toEqual({
      attr: "lineHeight",
      value: 1.15,
    });
    expect(
      PARAGRAPH_FORMAT_CLASS_TABLE.get("sd-line-height-at-least-1p5"),
    ).toEqual({
      attr: "lineHeightAtLeast",
      value: 1.5,
    });
    expect(
      PARAGRAPH_FORMAT_CLASS_TABLE.get("sd-line-height-exact-0p25"),
    ).toEqual({
      attr: "lineHeightExact",
      value: 0.25,
    });
  });

  it("accepts on-grid values within bounds and rejects invalid inputs", () => {
    expect(isValidParagraphFormatValue("indentStart", 0)).toBe(true);
    expect(isValidParagraphFormatValue("indentStart", 6)).toBe(true);
    expect(isValidParagraphFormatValue("indentStart", 6.25)).toBe(false);
    expect(isValidParagraphFormatValue("indentStart", -0.25)).toBe(false);
    expect(isValidParagraphFormatValue("indentStart", 0.3)).toBe(false);
    expect(isValidParagraphFormatValue("textIndent", 0)).toBe(true);
    expect(isValidParagraphFormatValue("textIndent", -4)).toBe(true);
    expect(isValidParagraphFormatValue("textIndent", -0.25)).toBe(true);
    expect(isValidParagraphFormatValue("textIndent", 4.25)).toBe(false);
    expect(isValidParagraphFormatValue("textIndent", -4.25)).toBe(false);
    expect(isValidParagraphFormatValue("spaceBefore", 0)).toBe(true);
    expect(isValidParagraphFormatValue("spaceBefore", 4)).toBe(true);
    expect(isValidParagraphFormatValue("spaceBefore", -0.25)).toBe(false);
    expect(isValidParagraphFormatValue("lineHeight", 1)).toBe(true);
    expect(isValidParagraphFormatValue("lineHeight", 1.05)).toBe(true);
    expect(isValidParagraphFormatValue("lineHeight", 3)).toBe(true);
    expect(isValidParagraphFormatValue("lineHeight", 0.95)).toBe(false);
    expect(isValidParagraphFormatValue("lineHeight", 3.05)).toBe(false);
    expect(isValidParagraphFormatValue("lineHeight", 1.13)).toBe(false);
    expect(isValidParagraphFormatValue("lineHeightAtLeast", 0.25)).toBe(true);
    expect(isValidParagraphFormatValue("lineHeightAtLeast", 1.5)).toBe(true);
    expect(isValidParagraphFormatValue("lineHeightAtLeast", 4)).toBe(true);
    expect(isValidParagraphFormatValue("lineHeightAtLeast", 0)).toBe(false);
    expect(isValidParagraphFormatValue("lineHeightAtLeast", 4.25)).toBe(false);
    expect(isValidParagraphFormatValue("lineHeightAtLeast", 1.13)).toBe(false);
    expect(isValidParagraphFormatValue("lineHeightExact", 0.25)).toBe(true);
    expect(isValidParagraphFormatValue("lineHeightExact", 2.75)).toBe(true);
    expect(isValidParagraphFormatValue("lineHeightExact", 4)).toBe(true);
    expect(isValidParagraphFormatValue("lineHeightExact", 0)).toBe(false);
    expect(isValidParagraphFormatValue("lineHeightExact", 4.25)).toBe(false);
    expect(isValidParagraphFormatValue("lineHeightExact", 1.13)).toBe(false);
    for (const value of [
      null,
      undefined,
      "1",
      true,
      NaN,
      Infinity,
      -Infinity,
    ]) {
      expect(isValidParagraphFormatValue("indentStart", value)).toBe(false);
    }
  });

  it("maps canonical values to static classes with approved omission rules", () => {
    expect(paragraphFormatClass("indentStart", 0)).toBeNull();
    expect(paragraphFormatClass("indentStart", 0.25)).toBe(
      "sd-indent-start-0p25",
    );
    expect(paragraphFormatClass("indentStart", 5.75)).toBe(
      "sd-indent-start-5p75",
    );
    expect(paragraphFormatClass("indentEnd", 0)).toBeNull();
    expect(paragraphFormatClass("indentEnd", 6)).toBe("sd-indent-end-6");
    expect(paragraphFormatClass("textIndent", 0)).toBeNull();
    expect(paragraphFormatClass("textIndent", 1.25)).toBe(
      "sd-text-indent-1p25",
    );
    expect(paragraphFormatClass("textIndent", -0.25)).toBe(
      "sd-text-indent-h0p25",
    );
    expect(paragraphFormatClass("textIndent", -4)).toBe("sd-text-indent-h4");
    expect(paragraphFormatClass("spaceBefore", 0)).toBe("sd-space-before-0");
    expect(paragraphFormatClass("spaceAfter", 4)).toBe("sd-space-after-4");
    expect(paragraphFormatClass("lineHeight", 1)).toBe("sd-line-height-1");
    expect(paragraphFormatClass("lineHeight", 1.05)).toBe(
      "sd-line-height-1p05",
    );
    expect(paragraphFormatClass("lineHeight", 1.15)).toBe(
      "sd-line-height-1p15",
    );
    expect(paragraphFormatClass("lineHeight", 2.5)).toBe("sd-line-height-2p5");
    expect(paragraphFormatClass("lineHeight", 3)).toBe("sd-line-height-3");
    expect(paragraphFormatClass("lineHeightAtLeast", 0.25)).toBe(
      "sd-line-height-at-least-0p25",
    );
    expect(paragraphFormatClass("lineHeightAtLeast", 1.5)).toBe(
      "sd-line-height-at-least-1p5",
    );
    expect(paragraphFormatClass("lineHeightExact", 4)).toBe(
      "sd-line-height-exact-4",
    );
    for (const invalid of [null, "1", 0.3, 7, NaN, Infinity]) {
      expect(paragraphFormatClass("indentStart", invalid)).toBeNull();
      expect(paragraphFormatClass("lineHeight", invalid)).toBeNull();
    }
    for (const invalid of [null, "1", 0, 0.3, 1.13, 4.25, NaN, Infinity]) {
      expect(paragraphFormatClass("lineHeightAtLeast", invalid)).toBeNull();
      expect(paragraphFormatClass("lineHeightExact", invalid)).toBeNull();
    }
  });

  it("reads the matching attribute class from an element", () => {
    const element = document.createElement("p");
    element.className =
      "sd-space-after-1 sd-indent-start-1p5 sd-line-height-2 sd-text-indent-h1";
    expect(paragraphFormatAttrFromElement(element, "indentStart")).toBe(1.5);
    expect(paragraphFormatAttrFromElement(element, "textIndent")).toBe(-1);
    expect(paragraphFormatAttrFromElement(element, "spaceBefore")).toBeNull();
    expect(paragraphFormatAttrFromElement(element, "spaceAfter")).toBe(1);
    expect(paragraphFormatAttrFromElement(element, "lineHeight")).toBe(2);

    const atLeast = document.createElement("p");
    atLeast.className = "sd-line-height-at-least-1p5";
    expect(paragraphFormatAttrFromElement(atLeast, "lineHeightAtLeast")).toBe(
      1.5,
    );
    expect(
      paragraphFormatAttrFromElement(atLeast, "lineHeightExact"),
    ).toBeNull();

    const exact = document.createElement("p");
    exact.className = "sd-line-height-exact-2p25";
    expect(paragraphFormatAttrFromElement(exact, "lineHeightExact")).toBe(2.25);
  });

  it("classifies special indent and applies quick-menu toggle semantics", () => {
    expect(specialIndentKindOf(null)).toBe("none");
    expect(specialIndentKindOf(0)).toBe("none");
    expect(specialIndentKindOf("0.5")).toBe("none");
    expect(specialIndentKindOf(0.5)).toBe("first");
    expect(specialIndentKindOf(-1.25)).toBe("hanging");

    expect(specialIndentValue(0.75, "none")).toBeNull();
    expect(specialIndentValue(null, "first")).toBe(0.5);
    expect(specialIndentValue(0, "hanging")).toBe(-0.5);
    expect(specialIndentValue(0.75, "hanging")).toBe(-0.75);
    expect(specialIndentValue(-1.25, "first")).toBe(1.25);
    expect(specialIndentValue(-1.25, "hanging")).toBe(-1.25);
    expect(specialIndentValue(0.3, "first")).toBe(0.5);
    expect(specialIndentValue(4, "hanging")).toBe(-4);
  });

  it("detects explicit positive spacing only for positive numeric overrides", () => {
    expect(hasExplicitPositiveSpacing(null)).toBe(false);
    expect(hasExplicitPositiveSpacing(undefined)).toBe(false);
    expect(hasExplicitPositiveSpacing(0)).toBe(false);
    expect(hasExplicitPositiveSpacing(-1)).toBe(false);
    expect(hasExplicitPositiveSpacing("1")).toBe(false);
    expect(hasExplicitPositiveSpacing(0.25)).toBe(true);
    expect(hasExplicitPositiveSpacing(1)).toBe(true);
  });

  it("adjusts quick indentation in 0.5rem steps and clamps 0–6rem", () => {
    expect(adjustIndentStart(null, 0.5)).toBe(0.5);
    expect(adjustIndentStart(0.5, 0.5)).toBe(1);
    expect(adjustIndentStart(1, -0.5)).toBe(0.5);
    expect(adjustIndentStart(null, -0.5)).toBe(0);
    expect(adjustIndentStart(0.25, -0.5)).toBe(0);
    expect(adjustIndentStart(5.75, 0.5)).toBe(6);
    expect(adjustIndentStart(6, 0.5)).toBe(6);
    expect(adjustIndentStart("bogus", 0.5)).toBe(0.5);
    expect(formatValueText(-0)).toBe("0");
  });
});

describe("ParagraphFormatExtension", () => {
  const extensions = [
    StarterKit.configure({ codeBlock: false }),
    ParagraphFormatExtension,
    TextAlignExtension,
  ];

  it("parses combined formatting classes and renders canonical classes", () => {
    const parsed = generateJSON(
      [
        '<p class="sd-indent-start-1p5 sd-space-before-0 sd-space-after-2 sd-text-indent-h0p75 sd-line-height-1p15">formatted</p>',
        '<h2 class="sd-indent-end-2 sd-text-indent-1 sd-line-height-3">heading</h2>',
        '<p class="sd-space-before-0p5">partial</p>',
      ].join(""),
      extensions,
    ) as {
      content?: Array<{ type?: string; attrs?: Record<string, unknown> }>;
    };
    expect(parsed.content?.[0]?.attrs).toMatchObject({
      indentStart: 1.5,
      spaceBefore: 0,
      spaceAfter: 2,
      textIndent: -0.75,
      lineHeight: 1.15,
    });
    expect(parsed.content?.[1]?.attrs).toMatchObject({
      level: 2,
      indentEnd: 2,
      textIndent: 1,
      lineHeight: 3,
    });
    expect(parsed.content?.[2]?.attrs).toMatchObject({ spaceBefore: 0.5 });

    const html = generateHTML(
      doc(
        paragraph("formatted", {
          indentStart: 1,
          spaceBefore: 0,
          spaceAfter: 0.25,
          textIndent: -0.5,
          lineHeight: 1,
        }),
        heading("heading", {
          indentEnd: 6,
          textIndent: 4,
          lineHeight: 2.5,
        }),
        paragraph("zero indent", { indentStart: 0, textIndent: 0 }),
      ),
      extensions,
    );
    expect(html).toContain(
      '<p class="sd-indent-start-1 sd-text-indent-h0p5 sd-space-before-0 sd-space-after-0p25 sd-line-height-1">formatted</p>',
    );
    expect(html).toContain(
      '<h2 class="sd-indent-end-6 sd-text-indent-4 sd-line-height-2p5">heading</h2>',
    );
    expect(html).toContain("<p>zero indent</p>");
  });

  it("parses and renders At least and Exactly line-spacing classes", () => {
    const parsed = generateJSON(
      [
        '<p class="sd-indent-start-1 sd-line-height-at-least-1p5">at least</p>',
        '<h2 class="sd-line-height-exact-2p25">exactly</h2>',
      ].join(""),
      extensions,
    ) as {
      content?: Array<{ type?: string; attrs?: Record<string, unknown> }>;
    };
    expect(parsed.content?.[0]?.attrs).toMatchObject({
      indentStart: 1,
      lineHeightAtLeast: 1.5,
    });
    expect(parsed.content?.[1]?.attrs).toMatchObject({
      level: 2,
      lineHeightExact: 2.25,
    });

    const html = generateHTML(
      doc(
        paragraph("at least", { lineHeightAtLeast: 1.5, indentEnd: 0.5 }),
        heading("exact", { lineHeightExact: 2.25 }),
      ),
      extensions,
    );
    expect(html).toContain(
      '<p class="sd-indent-end-0p5 sd-line-height-at-least-1p5">at least</p>',
    );
    expect(html).toContain('<h2 class="sd-line-height-exact-2p25">exact</h2>');
  });

  it("keeps line-spacing attrs mutually exclusive when a mode is applied", () => {
    const editor = new Editor({
      extensions,
      content: doc(
        paragraph("one", { lineHeightAtLeast: 1.5 }),
        paragraph("two", { lineHeightExact: 2 }),
        paragraph("conflict", {
          lineHeight: 1.5,
          lineHeightAtLeast: 1.25,
        }),
      ),
    });
    try {
      editor.commands.setTextSelection({
        from: 1,
        to: editor.state.doc.content.size,
      });
      expect(editor.commands.setParagraphFormat({ lineHeight: 1.15 })).toBe(
        true,
      );
      expect(
        canonicalContent(editor.getJSON()).map((node) => node.attrs ?? {}),
      ).toEqual([
        { lineHeight: 1.15 },
        { lineHeight: 1.15 },
        { lineHeight: 1.15 },
      ]);

      expect(
        editor.commands.setParagraphFormat({ lineHeightAtLeast: 1.75 }),
      ).toBe(true);
      expect(
        canonicalContent(editor.getJSON()).map((node) => node.attrs ?? {}),
      ).toEqual([
        { lineHeightAtLeast: 1.75 },
        { lineHeightAtLeast: 1.75 },
        { lineHeightAtLeast: 1.75 },
      ]);

      expect(
        editor.commands.setParagraphFormat({ lineHeightExact: 2.25 }),
      ).toBe(true);
      expect(
        canonicalContent(editor.getJSON()).map((node) => node.attrs ?? {}),
      ).toEqual([
        { lineHeightExact: 2.25 },
        { lineHeightExact: 2.25 },
        { lineHeightExact: 2.25 },
      ]);
    } finally {
      editor.destroy();
    }
  });

  it("applies Special Indent None/First Line/Hanging per selected block", () => {
    const editor = new Editor({
      extensions,
      content: doc(
        paragraph("none"),
        paragraph("first", { textIndent: 0.75 }),
        paragraph("hanging", { textIndent: -1.25 }),
      ),
    });
    try {
      editor.commands.setTextSelection({
        from: 1,
        to: editor.state.doc.content.size,
      });
      expect(editor.commands.setSpecialIndent("first")).toBe(true);
      expect(
        canonicalContent(editor.getJSON()).map(
          (node) => node.attrs?.textIndent ?? null,
        ),
      ).toEqual([0.5, 0.75, 1.25]);

      expect(editor.commands.setSpecialIndent("hanging")).toBe(true);
      expect(
        canonicalContent(editor.getJSON()).map(
          (node) => node.attrs?.textIndent ?? null,
        ),
      ).toEqual([-0.5, -0.75, -1.25]);

      editor.commands.undo();
      expect(
        canonicalContent(editor.getJSON()).map(
          (node) => node.attrs?.textIndent ?? null,
        ),
      ).toEqual([0.5, 0.75, 1.25]);

      expect(editor.commands.setSpecialIndent("none")).toBe(true);
      expect(
        canonicalContent(editor.getJSON()).map(
          (node) => node.attrs?.textIndent ?? null,
        ),
      ).toEqual([null, null, null]);
      expect(editor.commands.setSpecialIndent("none")).toBe(false);

      editor.commands.setTextSelection({ from: 1, to: 1 });
      expect(editor.commands.setSpecialIndent("hanging")).toBe(true);
      expect(canonicalContent(editor.getJSON())[0]?.attrs?.textIndent).toBe(
        -0.5,
      );
      expect(editor.commands.setSpecialIndent("hanging")).toBe(false);
    } finally {
      editor.destroy();
    }
  });

  it("collects selected paragraphs and headings including nested blocks", () => {
    const editor = new Editor({
      extensions,
      content: doc(
        paragraph("first"),
        heading("second"),
        {
          type: "blockquote",
          content: [paragraph("third")],
        },
        {
          type: "paragraph",
          content: [
            { type: "text", text: "line one" },
            { type: "hardBreak" },
            { type: "text", text: "line two" },
          ],
        },
      ),
    });
    try {
      const blocks = selectedParagraphBlocks(editor);
      expect(blocks).toHaveLength(1);
      expect(blocks[0]?.node.type.name).toBe("paragraph");

      const positions = new Map<string, { from: number; to: number }>();
      editor.state.doc.descendants((node, pos) => {
        if (node.type.name !== "paragraph" && node.type.name !== "heading") {
          return true;
        }
        const text = node.textContent;
        positions.set(text, { from: pos + 1, to: pos + node.nodeSize - 1 });
        return false;
      });
      const first = positions.get("first");
      if (!first) throw new Error("missing first block");
      const fourth = positions.get("line oneline two");
      if (!fourth) throw new Error("missing fourth block");
      editor.commands.setTextSelection({ from: first.from, to: fourth.to });
      const selected = selectedParagraphBlocks(editor);
      expect(selected.map(({ node }) => node.textContent)).toEqual([
        "first",
        "second",
        "third",
        "line oneline two",
      ]);
    } finally {
      editor.destroy();
    }
  });

  it("applies and resets formatting atomically while preserving alignment and levels", () => {
    const editor = new Editor({
      extensions,
      content: doc(
        paragraph("one", { textAlign: "center" }),
        paragraph("two"),
        paragraph("three", { indentStart: 1, lineHeight: 1.5 }),
      ),
    });
    try {
      const positions: Array<{ from: number; to: number }> = [];
      editor.state.doc.descendants((node, pos) => {
        if (node.type.name !== "paragraph") return true;
        positions.push({ from: pos + 1, to: pos + node.nodeSize - 1 });
        return false;
      });
      const first = positions[0];
      const second = positions[1];
      if (!first || !second) throw new Error("missing paragraphs");
      editor.commands.setTextSelection({ from: first.from, to: second.to });

      expect(
        editor.commands.setParagraphFormat({
          indentStart: 1,
          textIndent: 0.5,
          spaceAfter: 0,
          lineHeight: 1,
        }),
      ).toBe(true);
      expect(
        editor.commands.setParagraphFormat({ lineHeightExact: 1.75 }),
      ).toBe(true);
      let [one, two, three] = canonicalContent(editor.getJSON());
      expect(one?.attrs).toEqual({
        textAlign: "center",
        indentStart: 1,
        textIndent: 0.5,
        spaceAfter: 0,
        lineHeightExact: 1.75,
      });
      expect(two?.attrs).toEqual({
        indentStart: 1,
        textIndent: 0.5,
        spaceAfter: 0,
        lineHeightExact: 1.75,
      });
      expect(three?.attrs).toEqual({ indentStart: 1, lineHeight: 1.5 });

      editor.commands.undo();
      editor.commands.undo();
      [one, two, three] = canonicalContent(editor.getJSON());
      expect(one?.attrs).toEqual({ textAlign: "center" });
      expect(two?.attrs).toBeUndefined();
      expect(three?.attrs).toEqual({ indentStart: 1, lineHeight: 1.5 });

      editor.commands.setTextSelection({ from: first.from, to: second.to });
      expect(editor.commands.resetParagraphFormat()).toBe(false);
      expect(
        editor.commands.setParagraphFormat({
          indentStart: 1,
          spaceAfter: 0,
        }),
      ).toBe(true);
      expect(editor.commands.resetParagraphFormat()).toBe(true);
      [one, two, three] = canonicalContent(editor.getJSON());
      expect(one?.attrs).toEqual({ textAlign: "center" });
      expect(two?.attrs).toBeUndefined();
      expect(three?.attrs).toEqual({ indentStart: 1, lineHeight: 1.5 });
    } finally {
      editor.destroy();
    }
  });

  it("adjusts each selected block's indent start independently within bounds", () => {
    const editor = new Editor({
      extensions,
      content: doc(
        paragraph("a"),
        paragraph("b", { indentStart: 5.75 }),
        paragraph("c", { indentStart: 0.25 }),
      ),
    });
    try {
      const positions: Array<{ from: number; to: number }> = [];
      editor.state.doc.descendants((node, pos) => {
        if (node.type.name !== "paragraph") return true;
        positions.push({ from: pos + 1, to: pos + node.nodeSize - 1 });
        return false;
      });
      const first = positions[0];
      const last = positions[2];
      if (!first || !last) throw new Error("missing paragraphs");
      editor.commands.setTextSelection({ from: first.from, to: last.to });
      expect(editor.commands.adjustParagraphIndent(0.5)).toBe(true);
      const indentStarts = () =>
        canonicalContent(editor.getJSON()).map(
          (node) => (node.attrs?.indentStart as number | undefined | null) ?? 0,
        );
      expect(indentStarts()).toEqual([0.5, 6, 0.75]);

      editor.commands.adjustParagraphIndent(-0.5);
      expect(indentStarts()).toEqual([0, 5.5, 0.25]);
    } finally {
      editor.destroy();
    }
  });
});

describe("canonicalizeParagraphFormat", () => {
  it("omits null/undefined and zero indentation, and keeps explicit 0/1", () => {
    const input = doc(
      paragraph("default", {
        indentStart: 0,
        indentEnd: null,
        textIndent: 0,
        spaceBefore: 0,
        spaceAfter: 0,
        lineHeight: 1,
        lineHeightAtLeast: null,
        lineHeightExact: undefined,
      }),
      paragraph("unset", {
        indentStart: null,
        indentEnd: undefined,
        textIndent: null,
        spaceBefore: null,
        spaceAfter: undefined,
        lineHeight: null,
        lineHeightAtLeast: null,
        lineHeightExact: null,
      }),
      heading("heading", {
        indentStart: 0,
        indentEnd: 0,
        textIndent: 0,
        spaceBefore: 0,
        spaceAfter: 0,
        lineHeight: 1,
        lineHeightAtLeast: null,
        lineHeightExact: null,
      }),
    );
    expect(canonicalizeParagraphFormat(input)).toEqual({
      type: "doc",
      content: [
        {
          type: "paragraph",
          attrs: {
            spaceBefore: 0,
            spaceAfter: 0,
            lineHeight: 1,
          },
          content: [{ type: "text", text: "default" }],
        },
        { type: "paragraph", content: [{ type: "text", text: "unset" }] },
        {
          type: "heading",
          attrs: {
            level: 2,
            spaceBefore: 0,
            spaceAfter: 0,
            lineHeight: 1,
          },
          content: [{ type: "text", text: "heading" }],
        },
      ],
    });
  });

  it("keeps canonical and invalid values recursively without mutating input", () => {
    const input = doc(
      paragraph("canonical", {
        indentStart: 1.25,
        textIndent: -4,
        lineHeight: 3,
      }),
      paragraph("at least", { lineHeightAtLeast: 1.5 }),
      paragraph("exactly", { lineHeightExact: 2.25 }),
      {
        type: "blockquote",
        content: [
          paragraph("nested", {
            spaceBefore: 4,
            textIndent: 0.25,
          }),
        ],
      },
      paragraph("invalid", {
        indentStart: "1",
        indentEnd: 0.3,
        textIndent: true,
        spaceBefore: -1,
        spaceAfter: 9,
        lineHeight: NaN,
        lineHeightAtLeast: 0,
        lineHeightExact: 1.13,
      }),
      paragraph("conflicting", {
        lineHeight: 1.5,
        lineHeightAtLeast: 1.5,
        lineHeightExact: 2,
      }),
      {
        type: "blockquote",
        attrs: { indentStart: 1, textAlign: "center" },
        content: [paragraph("wrong node")],
      },
    );
    const snapshot = structuredClone(input);
    const canonical = canonicalizeParagraphFormat(input);
    expect(canonical).toEqual(snapshot);
    expect(input).toEqual(snapshot);
  });

  it("returns non-document primitives unchanged and strips empty attrs objects", () => {
    expect(canonicalizeParagraphFormat("value")).toBe("value");
    expect(canonicalizeParagraphFormat(null)).toBeNull();
    expect(
      canonicalizeParagraphFormat(paragraph("empty attrs", { indentStart: 0 })),
    ).toEqual({
      type: "paragraph",
      content: [{ type: "text", text: "empty attrs" }],
    });
  });
});

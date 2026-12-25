import {
  Editor,
  generateHTML,
  generateJSON,
  type JSONContent,
} from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { describe, expect, it } from "vitest";

import {
  TEXT_ALIGN_VALUES,
  canonicalizeTextAlign,
  isTextAlign,
  textAlignClass,
} from "./textAlign";
import { TextAlignExtension } from "./textAlignExtension";

describe("text alignment helpers", () => {
  it("recognizes only the four canonical alignment values", () => {
    expect(TEXT_ALIGN_VALUES).toEqual(["left", "center", "right", "justify"]);
    for (const value of TEXT_ALIGN_VALUES) {
      expect(isTextAlign(value)).toBe(true);
    }
    for (const value of ["Center", "middle", "", null, undefined, 3]) {
      expect(isTextAlign(value)).toBe(false);
    }
  });

  it("maps center/right/justify to published classes and leaves left cleared", () => {
    expect(textAlignClass("center")).toBe("sd-align-center");
    expect(textAlignClass("right")).toBe("sd-align-right");
    expect(textAlignClass("justify")).toBe("sd-align-justify");
    expect(textAlignClass("left")).toBeNull();
    expect(textAlignClass("middle")).toBeNull();
    expect(textAlignClass(null)).toBeNull();
  });
});

describe("TextAlignExtension", () => {
  const extensions = [
    StarterKit.configure({ codeBlock: false }),
    TextAlignExtension,
  ];

  it("parses and renders sd-align-* classes and inline text-align styles", () => {
    const parsed = generateJSON(
      [
        '<p class="sd-align-center">center</p>',
        '<h2 class="sd-align-right">right heading</h2>',
        '<p style="text-align: justify">justify</p>',
        '<p class="sd-align-left">left default</p>',
      ].join(""),
      extensions,
    ) as {
      content?: Array<{ type?: string; attrs?: Record<string, unknown> }>;
    };
    expect(parsed.content?.[0]).toMatchObject({
      type: "paragraph",
      attrs: { textAlign: "center" },
    });
    expect(parsed.content?.[1]).toMatchObject({
      type: "heading",
      attrs: { level: 2, textAlign: "right" },
    });
    expect(parsed.content?.[2]).toMatchObject({
      type: "paragraph",
      attrs: { textAlign: "justify" },
    });
    expect(parsed.content?.[3]?.attrs?.textAlign ?? null).toBeNull();

    const html = generateHTML(
      {
        type: "doc",
        content: [
          {
            type: "paragraph",
            attrs: { textAlign: "center" },
            content: [{ type: "text", text: "center" }],
          },
          {
            type: "heading",
            attrs: { level: 2, textAlign: "justify" },
            content: [{ type: "text", text: "heading" }],
          },
        ],
      },
      extensions,
    );
    expect(html).toContain('<p class="sd-align-center">center</p>');
    expect(html).toContain('<h2 class="sd-align-justify">heading</h2>');
  });

  it("applies and clears alignment across selected nested headings and paragraphs in one undoable transaction", () => {
    const content: JSONContent = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          attrs: { textAlign: "center" },
          content: [{ type: "text", text: "Top" }],
        },
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "Heading" }],
        },
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "Nested list" }],
                },
              ],
            },
          ],
        },
        {
          type: "blockquote",
          content: [
            {
              type: "paragraph",
              attrs: { textAlign: "justify" },
              content: [{ type: "text", text: "Nested quote" }],
            },
          ],
        },
        {
          type: "paragraph",
          content: [{ type: "text", text: "Bottom" }],
        },
      ],
    };
    const editor = new Editor({ extensions, content });
    const blockAttrs = () => {
      const blocks: Array<Record<string, unknown>> = [];
      editor.state.doc.descendants((node) => {
        if (node.type.name === "paragraph" || node.type.name === "heading") {
          blocks.push({ ...node.attrs });
        }
        return true;
      });
      return blocks;
    };
    try {
      const initial = blockAttrs();
      expect(initial.map((attrs) => attrs.textAlign ?? null)).toEqual([
        "center",
        null,
        null,
        "justify",
        null,
      ]);
      editor.commands.setTextSelection({
        from: 1,
        to: editor.state.doc.content.size - 1,
      });
      expect(editor.commands.setTextAlign("right")).toBe(true);
      expect(blockAttrs().map((attrs) => attrs.textAlign)).toEqual([
        "right",
        "right",
        "right",
        "right",
        "right",
      ]);

      editor.commands.undo();
      expect(blockAttrs().map((attrs) => attrs.textAlign ?? null)).toEqual([
        "center",
        null,
        null,
        "justify",
        null,
      ]);

      editor.commands.setTextSelection({
        from: 1,
        to: editor.state.doc.content.size - 1,
      });
      expect(editor.commands.unsetTextAlign()).toBe(true);
      expect(blockAttrs().map((attrs) => attrs.textAlign ?? null)).toEqual([
        null,
        null,
        null,
        null,
        null,
      ]);
      editor.commands.undo();
      expect(blockAttrs().map((attrs) => attrs.textAlign ?? null)).toEqual([
        "center",
        null,
        null,
        "justify",
        null,
      ]);
    } finally {
      editor.destroy();
    }
  });
});

describe("canonicalizeTextAlign", () => {
  it("omits null and default left alignment on paragraphs and headings", () => {
    const input = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          attrs: { textAlign: "left" },
          content: [{ type: "text", text: "left" }],
        },
        {
          type: "paragraph",
          attrs: { textAlign: null },
          content: [{ type: "text", text: "null" }],
        },
        {
          type: "heading",
          attrs: { level: 2, textAlign: "left" },
          content: [{ type: "text", text: "heading" }],
        },
      ],
    };
    expect(canonicalizeTextAlign(input)).toEqual({
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "left" }] },
        { type: "paragraph", content: [{ type: "text", text: "null" }] },
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "heading" }],
        },
      ],
    });
  });

  it("keeps canonical non-default alignment recursively in nested blocks", () => {
    const input = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          attrs: { textAlign: "center" },
          content: [{ type: "text", text: "center" }],
        },
        {
          type: "heading",
          attrs: { level: 3, textAlign: "justify" },
          content: [{ type: "text", text: "justify" }],
        },
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  attrs: { textAlign: "right" },
                  content: [{ type: "text", text: "item" }],
                },
                {
                  type: "paragraph",
                  attrs: { textAlign: "left" },
                  content: [{ type: "text", text: "default item" }],
                },
              ],
            },
          ],
        },
        {
          type: "admonition",
          attrs: { kind: "note" },
          content: [
            {
              type: "paragraph",
              attrs: { textAlign: "center" },
              content: [{ type: "text", text: "callout" }],
            },
          ],
        },
      ],
    };
    expect(canonicalizeTextAlign(input)).toEqual({
      type: "doc",
      content: [
        {
          type: "paragraph",
          attrs: { textAlign: "center" },
          content: [{ type: "text", text: "center" }],
        },
        {
          type: "heading",
          attrs: { level: 3, textAlign: "justify" },
          content: [{ type: "text", text: "justify" }],
        },
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  attrs: { textAlign: "right" },
                  content: [{ type: "text", text: "item" }],
                },
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "default item" }],
                },
              ],
            },
          ],
        },
        {
          type: "admonition",
          attrs: { kind: "note" },
          content: [
            {
              type: "paragraph",
              attrs: { textAlign: "center" },
              content: [{ type: "text", text: "callout" }],
            },
          ],
        },
      ],
    });
  });

  it("preserves empty and unknown alignment values for fail-loud server validation", () => {
    const input = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          attrs: { textAlign: "" },
          content: [{ type: "text", text: "empty" }],
        },
        {
          type: "paragraph",
          attrs: { textAlign: "middle" },
          content: [{ type: "text", text: "unknown" }],
        },
        {
          type: "heading",
          attrs: { level: 1, textAlign: "Center" },
          content: [{ type: "text", text: "uppercase" }],
        },
        {
          type: "blockquote",
          attrs: { textAlign: "center" },
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text: "wrong node" }],
            },
          ],
        },
      ],
    };
    expect(canonicalizeTextAlign(input)).toEqual(input);
  });

  it("returns non-document values unchanged", () => {
    expect(canonicalizeTextAlign("value")).toBe("value");
    expect(canonicalizeTextAlign(null)).toBeNull();
  });
});

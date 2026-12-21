import { describe, expect, it } from "vitest";

import {
  ADMONITION_TITLE_REQUIRED,
  ADMONITION_TYPES,
  DEFAULT_ADMONITION_TITLE,
  admonitionNodeAttrs,
  admonitionType,
  canonicalizeAdmonitions,
  displayAdmonitionTitle,
  fixedAdmonitionTitle,
  isAdmonitionKind,
} from "./admonitions";

describe("admonition metadata", () => {
  it("lists the 11 published kinds in toolbar order with approved labels", () => {
    expect(ADMONITION_TYPES.map(({ kind }) => kind)).toEqual([
      "note",
      "seealso",
      "tip",
      "hint",
      "important",
      "attention",
      "caution",
      "warning",
      "danger",
      "error",
      "admonition",
    ]);
    expect(ADMONITION_TYPES.map(({ label }) => label)).toEqual([
      "Note",
      "See also",
      "Tip",
      "Hint",
      "Important",
      "Attention",
      "Caution",
      "Warning",
      "Danger",
      "Error",
      "Custom admonition",
    ]);
    expect(ADMONITION_TITLE_REQUIRED).toBe("Enter a title for the admonition.");
    expect(DEFAULT_ADMONITION_TITLE).toBe("Admonition");
  });

  it("recognizes kinds and exposes the fixed Sphinx titles", () => {
    for (const kind of [
      "note",
      "seealso",
      "tip",
      "hint",
      "important",
      "attention",
      "caution",
      "warning",
      "danger",
      "error",
      "admonition",
    ]) {
      expect(isAdmonitionKind(kind)).toBe(true);
    }
    expect(isAdmonitionKind("versionadded")).toBe(false);
    expect(isAdmonitionKind(null)).toBe(false);
    expect(admonitionType("warning")?.fixedTitle).toBe("Warning");
    expect(fixedAdmonitionTitle("seealso")).toBe("See also");
    expect(fixedAdmonitionTitle("admonition")).toBeNull();
    expect(fixedAdmonitionTitle("unknown")).toBeNull();
  });

  it("uses fixed titles for typed kinds and normalized fallback for custom", () => {
    expect(displayAdmonitionTitle("note", "Ignored")).toBe("Note");
    expect(displayAdmonitionTitle("danger", null)).toBe("Danger");
    expect(displayAdmonitionTitle("admonition", "  Custom  ")).toBe("Custom");
    expect(displayAdmonitionTitle("admonition", "Line one\r\nline two")).toBe(
      "Line one line two",
    );
    expect(displayAdmonitionTitle("admonition", "   ")).toBe("Admonition");
    expect(displayAdmonitionTitle("admonition", null)).toBe("Admonition");
  });

  it("builds schema attrs with a null placeholder for typed kinds", () => {
    expect(admonitionNodeAttrs("note")).toEqual({ kind: "note", title: null });
    expect(admonitionNodeAttrs("admonition")).toEqual({
      kind: "admonition",
      title: "Admonition",
    });
  });
});

describe("canonicalizeAdmonitions", () => {
  it("serializes the canonical schema without mutating the input", () => {
    const input = {
      type: "doc",
      content: [
        {
          type: "admonition",
          attrs: { kind: "warning", title: "ignored" },
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text: "Typed body" }],
            },
          ],
        },
        {
          type: "admonition",
          attrs: { kind: "admonition", title: "  Custom\nTitle  " },
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text: "Custom body" }],
            },
          ],
        },
        {
          type: "admonition",
          attrs: { kind: "admonition", title: "   " },
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text: "Fallback body" }],
            },
          ],
        },
        {
          type: "admonition",
          attrs: { kind: "bogus", title: "drop" },
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text: "Normalized" }],
            },
          ],
        },
        {
          type: "paragraph",
          attrs: { custom: true },
          content: [{ type: "text", text: "Untouched" }],
        },
      ],
    };
    const snapshot = structuredClone(input);

    const result = canonicalizeAdmonitions(input) as typeof input;

    expect(input).toEqual(snapshot);
    expect(result.content.map((node) => node.attrs)).toEqual([
      { kind: "warning" },
      { kind: "admonition", title: "Custom Title" },
      { kind: "admonition", title: "Admonition" },
      { kind: "note" },
      { custom: true },
    ]);
    expect(result.content[0]?.content).toEqual(input.content[0]?.content);
  });

  it("recursively canonicalizes nested admonitions", () => {
    const result = canonicalizeAdmonitions({
      type: "doc",
      content: [
        {
          type: "admonition",
          attrs: { kind: "note" },
          content: [
            {
              type: "admonition",
              attrs: { kind: "admonition", title: "Nested" },
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "Deep" }],
                },
              ],
            },
          ],
        },
      ],
    }) as {
      content: Array<{ content: Array<{ attrs: Record<string, unknown> }> }>;
    };

    expect(result.content[0]?.content?.[0]?.attrs).toEqual({
      kind: "admonition",
      title: "Nested",
    });
  });

  it("returns non-document values unchanged", () => {
    expect(canonicalizeAdmonitions("value")).toBe("value");
    expect(canonicalizeAdmonitions(null)).toBeNull();
  });
});

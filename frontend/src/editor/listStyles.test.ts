import { describe, expect, it } from "vitest";

import {
  BULLET_LIST_STYLES,
  DEFAULT_BULLET_LIST_STYLE,
  DEFAULT_ORDERED_LIST_STYLE,
  MAX_RECENT_LIST_STYLES,
  ORDERED_LIST_DELIMITERS,
  ORDERED_LIST_FAMILIES,
  ORDERED_LIST_STYLES,
  RECENT_LIST_STYLES_KEY,
  canonicalizeListStyles,
  defaultListStyleForFamily,
  emptyRecentListStyles,
  isBulletListStyle,
  isListStyle,
  isOrderedListStyle,
  listStyleClass,
  listStyleFamily,
  listStyleFromElement,
  listStyleLabel,
  listStylePreview,
  readRecentListStyles,
  recordRecentListStyle,
} from "./listStyles";

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const values = new Map(Object.entries(initial));
  return {
    get length() {
      return values.size;
    },
    clear() {
      values.clear();
    },
    getItem(key) {
      return values.get(key) ?? null;
    },
    key(index) {
      return [...values.keys()][index] ?? null;
    },
    removeItem(key) {
      values.delete(key);
    },
    setItem(key, value) {
      values.set(key, value);
    },
  };
}

function elementWithClass(...classes: string[]): Element {
  const element = document.createElement("div");
  element.className = classes.join(" ");
  return element;
}

describe("list style catalog", () => {
  it("defines the approved 15 unordered tokens, glyphs, and labels", () => {
    expect(BULLET_LIST_STYLES).toHaveLength(15);
    expect(
      BULLET_LIST_STYLES.map((style) => [style.token, style.glyph]),
    ).toEqual([
      ["bullet-disc", "•"],
      ["bullet-circle", "○"],
      ["bullet-square", "■"],
      ["bullet-square-hollow", "□"],
      ["bullet-star", "★"],
      ["bullet-arrow", "→"],
      ["bullet-plus", "+"],
      ["bullet-dash", "–"],
      ["bullet-diamond", "◆"],
      ["bullet-diamond-hollow", "◇"],
      ["bullet-four-diamonds", "❖"],
      ["bullet-arrowhead", "➢"],
      ["bullet-check", "✓"],
      ["bullet-cross", "✗"],
      ["bullet-square-shadow", "❑"],
    ]);
    expect(new Set(BULLET_LIST_STYLES.map((style) => style.token)).size).toBe(
      15,
    );
    const glyphs: string[] = BULLET_LIST_STYLES.map((style) => style.glyph);
    expect(glyphs).not.toContain("☺");
    expect(glyphs).not.toContain("☹");
    expect(DEFAULT_BULLET_LIST_STYLE).toBe("bullet-disc");
  });

  it("defines all 15 ordered family/delimiter combinations with previews", () => {
    expect(ORDERED_LIST_FAMILIES.map((family) => family.id)).toEqual([
      "upper-roman",
      "upper-alpha",
      "decimal",
      "lower-alpha",
      "lower-roman",
    ]);
    expect(ORDERED_LIST_DELIMITERS.map((delimiter) => delimiter.id)).toEqual([
      "period",
      "paren",
      "parens",
    ]);
    expect(ORDERED_LIST_STYLES).toHaveLength(15);
    expect(new Set(ORDERED_LIST_STYLES.map((style) => style.token)).size).toBe(
      15,
    );
    expect(DEFAULT_ORDERED_LIST_STYLE).toBe("ordered-decimal-period");

    const decimalParens = ORDERED_LIST_STYLES.find(
      (style) => style.token === "ordered-decimal-parens",
    );
    expect(decimalParens).toMatchObject({
      family: "decimal",
      delimiter: "parens",
      label: "Decimal parentheses",
      preview: "(1)",
    });
    const romanParen = ORDERED_LIST_STYLES.find(
      (style) => style.token === "ordered-lower-roman-paren",
    );
    expect(romanParen).toMatchObject({
      label: "Lower Roman parenthesis",
      preview: "i)",
    });
    const upperAlphaPeriod = ORDERED_LIST_STYLES.find(
      (style) => style.token === "ordered-upper-alpha-period",
    );
    expect(upperAlphaPeriod).toMatchObject({
      label: "Upper Alpha period",
      preview: "A.",
    });

    for (const family of ORDERED_LIST_FAMILIES) {
      for (const delimiter of ORDERED_LIST_DELIMITERS) {
        const token = `ordered-${family.id}-${delimiter.id}`;
        expect(
          ORDERED_LIST_STYLES.some((style) => style.token === token),
          token,
        ).toBe(true);
      }
    }
  });

  it("guards tokens by family and maps classes, labels, and previews", () => {
    expect(isBulletListStyle("bullet-arrow")).toBe(true);
    expect(isBulletListStyle("ordered-decimal-period")).toBe(false);
    expect(isOrderedListStyle("ordered-upper-roman-parens")).toBe(true);
    expect(isOrderedListStyle("bullet-disc")).toBe(false);
    expect(isListStyle("ordered-lower-alpha-paren")).toBe(true);
    expect(isListStyle("bogus")).toBe(false);
    expect(isListStyle(null)).toBe(false);
    expect(isListStyle(42)).toBe(false);

    expect(listStyleFamily("bullet-check")).toBe("bullet");
    expect(listStyleFamily("ordered-decimal-paren")).toBe("ordered");
    expect(defaultListStyleForFamily("bullet")).toBe("bullet-disc");
    expect(defaultListStyleForFamily("ordered")).toBe("ordered-decimal-period");

    expect(listStyleClass("bullet-star")).toBe("sd-list-bullet-star");
    expect(listStyleClass("ordered-decimal-parens")).toBe(
      "sd-list-ordered-decimal-parens",
    );
    expect(listStyleClass("bullet-bogus")).toBeNull();
    expect(listStyleClass(undefined)).toBeNull();

    for (const style of [...BULLET_LIST_STYLES, ...ORDERED_LIST_STYLES]) {
      expect(listStyleLabel(style.token), style.token).toBe(style.label);
      expect(listStylePreview(style.token), style.token).toBe(
        "glyph" in style ? style.glyph : style.preview,
      );
    }
  });

  it("parses explicit style classes by family and ignores unrelated classes", () => {
    expect(
      listStyleFromElement(
        elementWithClass("sd-align-center", "sd-list-bullet-arrow"),
        "bullet",
      ),
    ).toBe("bullet-arrow");
    expect(
      listStyleFromElement(
        elementWithClass("sd-list-ordered-lower-roman-parens"),
        "ordered",
      ),
    ).toBe("ordered-lower-roman-parens");
    expect(
      listStyleFromElement(
        elementWithClass("sd-list-ordered-lower-roman-parens"),
        "bullet",
      ),
    ).toBeNull();
    expect(
      listStyleFromElement(elementWithClass("sd-list-bullet-star"), "ordered"),
    ).toBeNull();
    expect(
      listStyleFromElement(
        elementWithClass("sd-list-bullet-bogus", "unrelated"),
        "bullet",
      ),
    ).toBeNull();
    expect(listStyleFromElement(elementWithClass(), "bullet")).toBeNull();
  });
});

describe("Recent list styles", () => {
  it("uses the approved local storage key and empty default", () => {
    expect(RECENT_LIST_STYLES_KEY).toBe(
      "scriptorium-editor-recent-list-styles",
    );
    expect(MAX_RECENT_LIST_STYLES).toBe(5);
    expect(emptyRecentListStyles()).toEqual({ bullet: [], ordered: [] });
    expect(readRecentListStyles(null)).toEqual({ bullet: [], ordered: [] });
  });

  it("reads sanitized per-family lists and ignores corrupt stored values", () => {
    expect(
      readRecentListStyles(
        memoryStorage({
          [RECENT_LIST_STYLES_KEY]:
            '{"bullet":["bullet-star","bullet-disc","bullet-star","bad",3,"ordered-decimal-period"],"ordered":["ordered-decimal-paren","bogus","bullet-disc"]}',
        }),
      ),
    ).toEqual({
      bullet: ["bullet-star", "bullet-disc"],
      ordered: ["ordered-decimal-paren"],
    });

    expect(
      readRecentListStyles(
        memoryStorage({ [RECENT_LIST_STYLES_KEY]: "not json" }),
      ),
    ).toEqual({ bullet: [], ordered: [] });
    expect(
      readRecentListStyles(memoryStorage({ [RECENT_LIST_STYLES_KEY]: "[]" })),
    ).toEqual({ bullet: [], ordered: [] });
    expect(
      readRecentListStyles(
        memoryStorage({ [RECENT_LIST_STYLES_KEY]: '"string"' }),
      ),
    ).toEqual({ bullet: [], ordered: [] });
    expect(
      readRecentListStyles(
        memoryStorage({
          [RECENT_LIST_STYLES_KEY]:
            '{"bullet":"bullet-star","ordered":{"value":"ordered-decimal-period"}}',
        }),
      ),
    ).toEqual({ bullet: [], ordered: [] });
    expect(
      readRecentListStyles(
        memoryStorage({
          [RECENT_LIST_STYLES_KEY]: JSON.stringify({
            bullet: [
              "bullet-check",
              "bullet-cross",
              "bullet-star",
              "bullet-arrow",
              "bullet-plus",
              "bullet-dash",
            ],
          }),
        }),
      ),
    ).toEqual({
      bullet: [
        "bullet-check",
        "bullet-cross",
        "bullet-star",
        "bullet-arrow",
        "bullet-plus",
      ],
      ordered: [],
    });
  });

  it("records newest-first per family, dedupes, caps at five, and persists", () => {
    const storage = memoryStorage();
    let recent = emptyRecentListStyles();

    recent = recordRecentListStyle("bullet-star", storage);
    recent = recordRecentListStyle("ordered-decimal-paren", storage);
    recent = recordRecentListStyle("bullet-arrow", storage);
    recent = recordRecentListStyle("bullet-star", storage);
    expect(recent).toEqual({
      bullet: ["bullet-star", "bullet-arrow"],
      ordered: ["ordered-decimal-paren"],
    });

    for (const style of [
      "bullet-circle",
      "bullet-square",
      "bullet-check",
      "bullet-cross",
    ] as const) {
      recent = recordRecentListStyle(style, storage);
    }
    expect(recent.bullet).toEqual([
      "bullet-cross",
      "bullet-check",
      "bullet-square",
      "bullet-circle",
      "bullet-star",
    ]);
    expect(recent.ordered).toEqual(["ordered-decimal-paren"]);
    expect(readRecentListStyles(storage)).toEqual(recent);
    expect(JSON.parse(storage.getItem(RECENT_LIST_STYLES_KEY) ?? "")).toEqual(
      recent,
    );
  });

  it("ignores invalid styles and survives unavailable storage", () => {
    const storage = memoryStorage({
      [RECENT_LIST_STYLES_KEY]: '{"bullet":["bullet-star"],"ordered":[]}',
    });
    expect(recordRecentListStyle("bullet-bogus" as never, storage)).toEqual({
      bullet: ["bullet-star"],
      ordered: [],
    });
    expect(storage.getItem(RECENT_LIST_STYLES_KEY)).toBe(
      '{"bullet":["bullet-star"],"ordered":[]}',
    );

    const failing: Storage = {
      length: 0,
      clear: () => {
        throw new Error("unavailable");
      },
      getItem: () => {
        throw new Error("unavailable");
      },
      key: () => null,
      removeItem: () => undefined,
      setItem: () => {
        throw new Error("quota");
      },
    };
    expect(readRecentListStyles(failing)).toEqual({ bullet: [], ordered: [] });
    expect(recordRecentListStyle("bullet-star", failing)).toEqual({
      bullet: ["bullet-star"],
      ordered: [],
    });
    expect(recordRecentListStyle("bullet-star", null)).toEqual({
      bullet: ["bullet-star"],
      ordered: [],
    });
  });
});

describe("canonicalizeListStyles", () => {
  it("omits null/undefined listStyle attrs while preserving explicit and invalid values", () => {
    const input = {
      type: "doc",
      content: [
        {
          type: "bulletList",
          attrs: { listStyle: null },
          content: [{ type: "listItem", content: [{ type: "paragraph" }] }],
        },
        {
          type: "orderedList",
          attrs: { listStyle: undefined, start: 2, type: null },
          content: [{ type: "listItem", content: [{ type: "paragraph" }] }],
        },
        {
          type: "bulletList",
          attrs: { listStyle: "bullet-star" },
          content: [{ type: "listItem", content: [{ type: "paragraph" }] }],
        },
        {
          type: "orderedList",
          attrs: { listStyle: "ordered-decimal-period" },
          content: [
            {
              type: "listItem",
              content: [
                {
                  type: "bulletList",
                  attrs: { listStyle: "bullet-bogus" },
                  content: [
                    { type: "listItem", content: [{ type: "paragraph" }] },
                  ],
                },
              ],
            },
          ],
        },
        {
          type: "paragraph",
          attrs: { listStyle: "bullet-disc", textAlign: "center" },
        },
      ],
    };

    expect(canonicalizeListStyles(input)).toEqual({
      type: "doc",
      content: [
        {
          type: "bulletList",
          content: [{ type: "listItem", content: [{ type: "paragraph" }] }],
        },
        {
          type: "orderedList",
          attrs: { start: 2, type: null },
          content: [{ type: "listItem", content: [{ type: "paragraph" }] }],
        },
        {
          type: "bulletList",
          attrs: { listStyle: "bullet-star" },
          content: [{ type: "listItem", content: [{ type: "paragraph" }] }],
        },
        {
          type: "orderedList",
          attrs: { listStyle: "ordered-decimal-period" },
          content: [
            {
              type: "listItem",
              content: [
                {
                  type: "bulletList",
                  attrs: { listStyle: "bullet-bogus" },
                  content: [
                    { type: "listItem", content: [{ type: "paragraph" }] },
                  ],
                },
              ],
            },
          ],
        },
        {
          type: "paragraph",
          attrs: { listStyle: "bullet-disc", textAlign: "center" },
        },
      ],
    });
    expect(input.content[0]?.attrs).toEqual({ listStyle: null });
  });

  it("passes through non-object and non-list structures unchanged", () => {
    expect(canonicalizeListStyles(null)).toBeNull();
    expect(canonicalizeListStyles("text")).toBe("text");
    expect(
      canonicalizeListStyles({
        type: "doc",
        attrs: { listStyle: "bullet-disc" },
        content: [{ type: "paragraph", attrs: { listStyle: "bullet-disc" } }],
      }),
    ).toEqual({
      type: "doc",
      attrs: { listStyle: "bullet-disc" },
      content: [{ type: "paragraph", attrs: { listStyle: "bullet-disc" } }],
    });
  });
});

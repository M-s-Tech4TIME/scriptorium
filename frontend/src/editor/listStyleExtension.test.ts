import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { ListStyleExtension, mainListToggleKind } from "./listStyleExtension";
import { canonicalizeListStyles } from "./listStyles";

interface JsonNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: JsonNode[];
  text?: string;
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
}

const mounted: Array<{ editor: Editor; element: HTMLDivElement }> = [];

function mount(content: unknown): { editor: Editor; element: HTMLDivElement } {
  const element = document.createElement("div");
  document.body.appendChild(element);
  const editor = new Editor({
    element,
    extensions: [
      StarterKit.configure({ codeBlock: false }),
      ListStyleExtension,
    ],
    content: content as never,
  });
  mounted.push({ editor, element });
  return { editor, element };
}

afterEach(() => {
  while (mounted.length) {
    const entry = mounted.pop();
    entry?.editor.destroy();
    entry?.element.remove();
  }
  document.body.innerHTML = "";
});

function paragraph(text?: string, marks?: string[]): JsonNode {
  return {
    type: "paragraph",
    ...(text === undefined
      ? {}
      : {
          content: [
            {
              type: "text",
              text,
              ...(marks?.length
                ? { marks: marks.map((type) => ({ type })) }
                : {}),
            },
          ],
        }),
  };
}

function item(...content: JsonNode[]): JsonNode {
  return { type: "listItem", content };
}

function list(
  type: "bulletList" | "orderedList",
  content: JsonNode[],
  attrs?: Record<string, unknown>,
): JsonNode {
  return { type, ...(attrs ? { attrs } : {}), content };
}

function doc(...content: JsonNode[]): { type: "doc"; content: JsonNode[] } {
  return { type: "doc", content };
}

function textRange(editor: Editor, text: string): { from: number; to: number } {
  let range: { from: number; to: number } | null = null;
  editor.state.doc.descendants((node, pos) => {
    if (range) return false;
    if (!node.isText || !node.text) return true;
    const index = node.text.indexOf(text);
    if (index < 0) return true;
    range = { from: pos + index, to: pos + index + text.length };
    return false;
  });
  if (!range) throw new Error(`Text not found: ${text}`);
  return range;
}

function selectText(editor: Editor, text: string): void {
  editor.commands.setTextSelection(textRange(editor, text));
}

function selectBetween(editor: Editor, start: string, end: string): void {
  editor.commands.setTextSelection({
    from: textRange(editor, start).from,
    to: textRange(editor, end).to,
  });
}

function json(editor: Editor): JsonNode {
  return editor.getJSON() as unknown as JsonNode;
}

function compactNode(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(compactNode);
  if (typeof value !== "object" || value === null) return value;
  const node = value as Record<string, unknown>;
  const copy: Record<string, unknown> = { ...node };
  if (Array.isArray(node.content)) copy.content = node.content.map(compactNode);
  if (node.type === "doc" && Array.isArray(copy.content)) {
    const content = copy.content as Array<Record<string, unknown>>;
    const last = content.at(-1);
    if (
      last?.type === "paragraph" &&
      (last.content === undefined ||
        (Array.isArray(last.content) && last.content.length === 0))
    ) {
      content.pop();
    }
  }
  if (node.type === "bulletList" || node.type === "orderedList") {
    if (typeof node.attrs === "object" && node.attrs !== null) {
      const attrs: Record<string, unknown> = {
        ...(node.attrs as Record<string, unknown>),
      };
      if (attrs.listStyle === null || attrs.listStyle === undefined) {
        delete attrs.listStyle;
      }
      if (node.type === "orderedList") {
        if (attrs.start === 1) delete attrs.start;
        if (attrs.type === null) delete attrs.type;
      }
      if (Object.keys(attrs).length) {
        copy.attrs = attrs;
      } else {
        delete copy.attrs;
      }
    }
  }
  return copy;
}

function canonical(editor: Editor): JsonNode {
  return compactNode(canonicalizeListStyles(editor.getJSON())) as JsonNode;
}

function nodesOfType(node: JsonNode, type: string): JsonNode[] {
  const found: JsonNode[] = [];
  const visit = (current: JsonNode): void => {
    if (current.type === type) found.push(current);
    current.content?.forEach(visit);
  };
  visit(node);
  return found;
}

describe("ListStyleExtension attributes and rendering", () => {
  it("renders explicit styles with role=list and canonical depth classes", () => {
    const { editor, element } = mount(
      doc(
        list("bulletList", [item(paragraph("Star"))], {
          listStyle: "bullet-star",
        }),
        list("orderedList", [item(paragraph("Alpha"))], {
          listStyle: "ordered-upper-alpha-parens",
          start: 4,
        }),
        list("bulletList", [item(paragraph("Auto"))]),
      ),
    );

    expect(editor.getJSON()).toMatchObject({
      content: [
        { type: "bulletList", attrs: { listStyle: "bullet-star" } },
        {
          type: "orderedList",
          attrs: { listStyle: "ordered-upper-alpha-parens", start: 4 },
        },
        { type: "bulletList", attrs: { listStyle: null } },
      ],
    });

    const bullet = element.querySelectorAll("ul");
    expect(bullet[0]).toHaveAttribute("role", "list");
    expect(bullet[0]).toHaveClass("sd-list-bullet-star", "sd-depth-1");
    expect(bullet[1]).toHaveAttribute("role", "list");
    expect(bullet[1]).toHaveClass("sd-depth-1");
    expect(bullet[1]).not.toHaveClass("sd-list-bullet-disc");

    const ordered = element.querySelector("ol");
    expect(ordered).toHaveAttribute("role", "list");
    expect(ordered).toHaveAttribute("start", "4");
    expect(ordered).toHaveClass(
      "sd-list-ordered-upper-alpha-parens",
      "sd-depth-1",
    );
  });

  it("parses class directives from HTML and ignores invalid or wrong-family classes", () => {
    const { editor, element } = mount(doc(paragraph("seed")));

    expect(
      editor.commands.setContent(
        '<ul role="list" class="sd-list-bullet-arrow"><li><p>Arrow</p></li></ul>',
        { emitUpdate: false },
      ),
    ).toBe(true);
    expect(json(editor).content?.[0]).toMatchObject({
      type: "bulletList",
      attrs: { listStyle: "bullet-arrow" },
    });

    editor.commands.setContent(
      '<ol role="list" class="sd-list-ordered-lower-roman-paren" start="3"><li><p>Roman</p></li></ol>',
      { emitUpdate: false },
    );
    expect(json(editor).content?.[0]).toMatchObject({
      type: "orderedList",
      attrs: { listStyle: "ordered-lower-roman-paren", start: 3 },
    });

    editor.commands.setContent(
      '<ul role="list" class="sd-list-ordered-decimal-period"><li><p>Wrong</p></li></ul>',
      { emitUpdate: false },
    );
    expect(json(editor).content?.[0]).toMatchObject({
      type: "bulletList",
      attrs: { listStyle: null },
    });

    editor.commands.setContent(
      '<ol role="list" class="sd-list-bullet-star sd-list-unknown"><li><p>Wrong</p></li></ol>',
      { emitUpdate: false },
    );
    expect(json(editor).content?.[0]).toMatchObject({
      type: "orderedList",
      attrs: { listStyle: null },
    });

    expect(element.querySelector("ol")).toHaveAttribute("role", "list");
  });

  it("cycles overall list depth classes across nested mixed list types", () => {
    const { element } = mount(
      doc(
        list("bulletList", [
          item(
            paragraph("Depth one"),
            list("orderedList", [
              item(
                paragraph("Depth two"),
                list("bulletList", [
                  item(
                    paragraph("Depth three"),
                    list("orderedList", [
                      item(
                        paragraph("Depth four"),
                        list("bulletList", [item(paragraph("Depth five"))]),
                      ),
                    ]),
                  ),
                ]),
              ),
            ]),
          ),
        ]),
      ),
    );

    const lists = [...element.querySelectorAll("ul, ol")];
    expect(lists.map((node) => node.tagName)).toEqual([
      "UL",
      "OL",
      "UL",
      "OL",
      "UL",
    ]);
    expect(lists.map((node) => node.className)).toEqual([
      "sd-depth-1",
      "sd-depth-2",
      "sd-depth-3",
      "sd-depth-1",
      "sd-depth-2",
    ]);
    for (const node of lists) {
      expect(node).toHaveAttribute("role", "list");
    }
  });
});

describe("ListStyleExtension commands", () => {
  it("main button toggles auto lists and removes the list family regardless of style", () => {
    const { editor } = mount(doc(paragraph("Toggle me")));
    selectText(editor, "Toggle me");

    expect(editor.commands.toggleListFamily("bullet")).toBe(true);
    expect(canonical(editor).content?.[0]).toEqual({
      type: "bulletList",
      content: [item(paragraph("Toggle me"))],
    });
    expect(editor.getJSON().content?.[0]?.attrs).toMatchObject({
      listStyle: null,
    });

    expect(editor.commands.toggleListFamily("bullet")).toBe(true);
    expect(canonical(editor).content?.[0]).toEqual(paragraph("Toggle me"));

    editor.commands.setContent(
      doc(
        list("bulletList", [item(paragraph("Styled"))], {
          listStyle: "bullet-star",
        }),
      ),
      { emitUpdate: false },
    );
    selectText(editor, "Styled");
    expect(
      mainListToggleKind(editor.state.doc, editor.state.selection, "bullet"),
    ).toBe("remove");
    expect(editor.commands.toggleListFamily("bullet")).toBe(true);
    expect(canonical(editor)).toEqual(doc(paragraph("Styled")));
  });

  it("main button converts opposite list types to auto default lists", () => {
    const { editor } = mount(
      doc(
        list(
          "bulletList",
          [item(paragraph("Converted"), paragraph("Second"))],
          { listStyle: "bullet-star" },
        ),
      ),
    );
    selectText(editor, "Converted");

    expect(editor.commands.toggleListFamily("ordered")).toBe(true);
    expect(canonical(editor).content?.[0]).toEqual(
      list("orderedList", [item(paragraph("Converted"), paragraph("Second"))]),
    );
    expect(editor.getJSON().content?.[0]?.attrs).toMatchObject({
      listStyle: null,
      start: 1,
    });

    expect(editor.commands.toggleListFamily("bullet")).toBe(true);
    expect(canonical(editor).content?.[0]).toEqual(
      list("bulletList", [item(paragraph("Converted"), paragraph("Second"))]),
    );
  });

  it("main button converts and merges mixed selected lists", () => {
    const { editor } = mount(
      doc(
        list("bulletList", [item(paragraph("First"))], {
          listStyle: "bullet-arrow",
        }),
        list("orderedList", [item(paragraph("Second"))], {
          listStyle: "ordered-lower-alpha-paren",
          start: 2,
        }),
      ),
    );
    selectBetween(editor, "First", "Second");

    expect(editor.commands.toggleListFamily("bullet")).toBe(true);
    expect(canonical(editor)).toEqual(
      doc(
        list("bulletList", [
          item(paragraph("First")),
          item(paragraph("Second")),
        ]),
      ),
    );
  });

  it("main button wraps selected plain paragraphs and merges adjacent lists", () => {
    const { editor } = mount(
      doc(
        list("bulletList", [item(paragraph("First"))]),
        paragraph("Middle one"),
        paragraph("Middle two"),
        list("bulletList", [item(paragraph("Last"))]),
      ),
    );
    selectBetween(editor, "Middle one", "Middle two");

    expect(editor.commands.toggleListFamily("bullet")).toBe(true);
    expect(canonical(editor)).toEqual(
      doc(
        list("bulletList", [
          item(paragraph("First")),
          item(paragraph("Middle one")),
          item(paragraph("Middle two")),
          item(paragraph("Last")),
        ]),
      ),
    );
  });

  it("applies an exact style to plain paragraphs as one list", () => {
    const { editor } = mount(
      doc(
        paragraph("Before"),
        paragraph("One"),
        paragraph("Two"),
        paragraph("After"),
      ),
    );
    selectBetween(editor, "One", "Two");

    expect(editor.commands.applyListStyle("bullet-arrow")).toBe(true);
    expect(canonical(editor)).toEqual(
      doc(
        paragraph("Before"),
        list("bulletList", [item(paragraph("One")), item(paragraph("Two"))], {
          listStyle: "bullet-arrow",
        }),
        paragraph("After"),
      ),
    );
  });

  it("wraps a plain paragraph nested in a blockquote", () => {
    const { editor } = mount(
      doc({
        type: "blockquote",
        content: [paragraph("Quoted")],
      } as JsonNode),
    );
    selectText(editor, "Quoted");

    expect(editor.commands.applyListStyle("ordered-decimal-paren")).toBe(true);
    expect(canonical(editor)).toEqual(
      doc({
        type: "blockquote",
        content: [
          list("orderedList", [item(paragraph("Quoted"))], {
            listStyle: "ordered-decimal-paren",
          }),
        ],
      } as JsonNode),
    );
  });

  it("applies styles only to touched nested levels and leaves others alone", () => {
    const nested = doc(
      list(
        "orderedList",
        [
          item(
            paragraph("Outer one"),
            list(
              "bulletList",
              [
                item(
                  paragraph("Inner bullet"),
                  list("orderedList", [item(paragraph("Deep auto"))]),
                ),
              ],
              { listStyle: "bullet-star" },
            ),
          ),
          item(paragraph("Outer two")),
        ],
        { listStyle: "ordered-upper-roman-parens", start: 3 },
      ),
    );

    const inner = mount(nested);
    selectText(inner.editor, "Inner bullet");
    expect(inner.editor.commands.applyListStyle("bullet-circle")).toBe(true);
    expect(canonical(inner.editor)).toEqual(
      doc(
        list(
          "orderedList",
          [
            item(
              paragraph("Outer one"),
              list(
                "bulletList",
                [
                  item(
                    paragraph("Inner bullet"),
                    list("orderedList", [item(paragraph("Deep auto"))]),
                  ),
                ],
                { listStyle: "bullet-circle" },
              ),
            ),
            item(paragraph("Outer two")),
          ],
          { listStyle: "ordered-upper-roman-parens", start: 3 },
        ),
      ),
    );

    const outer = mount(nested);
    selectText(outer.editor, "Outer one");
    expect(outer.editor.commands.applyListStyle("bullet-arrow")).toBe(true);
    expect(canonical(outer.editor)).toEqual(
      doc(
        list(
          "bulletList",
          [
            item(
              paragraph("Outer one"),
              list(
                "bulletList",
                [
                  item(
                    paragraph("Inner bullet"),
                    list("orderedList", [item(paragraph("Deep auto"))]),
                  ),
                ],
                { listStyle: "bullet-star" },
              ),
            ),
            item(paragraph("Outer two")),
          ],
          { listStyle: "bullet-arrow" },
        ),
      ),
    );

    const spanned = mount(nested);
    selectBetween(spanned.editor, "Outer one", "Deep auto");
    expect(
      spanned.editor.commands.applyListStyle("ordered-lower-alpha-paren"),
    ).toBe(true);
    const result = canonical(spanned.editor);
    const lists = nodesOfType(result, "orderedList");
    expect(lists).toHaveLength(3);
    expect(lists[0]?.attrs).toEqual({
      listStyle: "ordered-lower-alpha-paren",
      start: 3,
    });
    expect(lists[1]?.attrs).toEqual({
      listStyle: "ordered-lower-alpha-paren",
    });
    expect(lists[2]?.attrs).toEqual({
      listStyle: "ordered-lower-alpha-paren",
    });
    expect(nodesOfType(result, "bulletList")).toHaveLength(0);
  });

  it("preserves ordered start while changing ordered style and resets on family conversion", () => {
    const { editor } = mount(
      doc(
        list("orderedList", [item(paragraph("Fifth"))], {
          listStyle: "ordered-decimal-period",
          start: 5,
        }),
      ),
    );
    selectText(editor, "Fifth");

    expect(editor.commands.applyListStyle("ordered-upper-alpha-paren")).toBe(
      true,
    );
    expect(canonical(editor).content?.[0]).toEqual(
      list("orderedList", [item(paragraph("Fifth"))], {
        listStyle: "ordered-upper-alpha-paren",
        start: 5,
      }),
    );

    expect(editor.commands.applyListStyle("bullet-plus")).toBe(true);
    expect(canonical(editor).content?.[0]).toEqual(
      list("bulletList", [item(paragraph("Fifth"))], {
        listStyle: "bullet-plus",
      }),
    );

    expect(editor.commands.applyListStyle("ordered-lower-roman-period")).toBe(
      true,
    );
    expect(canonical(editor).content?.[0]).toEqual(
      list("orderedList", [item(paragraph("Fifth"))], {
        listStyle: "ordered-lower-roman-period",
      }),
    );
  });

  it("removes touched lists with None and rejects invalid styles or missing lists", () => {
    const nested = doc(
      list(
        "orderedList",
        [
          item(
            paragraph("Outer one"),
            list(
              "bulletList",
              [
                item(
                  paragraph("Inner bullet"),
                  list("orderedList", [item(paragraph("Deep"))]),
                ),
              ],
              { listStyle: "bullet-star" },
            ),
          ),
        ],
        { listStyle: "ordered-decimal-period" },
      ),
    );

    const inner = mount(nested);
    selectText(inner.editor, "Inner bullet");
    expect(inner.editor.commands.applyListStyle(null)).toBe(true);
    const afterInner = canonical(inner.editor);
    expect(nodesOfType(afterInner, "bulletList")).toHaveLength(0);
    expect(nodesOfType(afterInner, "orderedList")).toHaveLength(2);
    expect(afterInner.content?.[0]).toMatchObject({
      type: "orderedList",
      attrs: { listStyle: "ordered-decimal-period" },
    });

    const outer = mount(nested);
    selectText(outer.editor, "Outer one");
    expect(outer.editor.commands.applyListStyle(null)).toBe(true);
    const afterOuter = canonical(outer.editor);
    expect(afterOuter.content?.[0]?.type).toBe("paragraph");
    expect(nodesOfType(afterOuter, "bulletList")).toHaveLength(1);

    const plain = mount(doc(paragraph("No list")));
    selectText(plain.editor, "No list");
    expect(plain.editor.commands.applyListStyle(null)).toBe(false);
    expect(plain.editor.commands.applyListStyle("not-a-style" as never)).toBe(
      false,
    );
    expect(canonical(plain.editor)).toEqual(doc(paragraph("No list")));
  });

  it("preserves selected text and caret position when None unwraps a list", () => {
    const selected = mount(
      doc(list("bulletList", [item(paragraph("One")), item(paragraph("Two"))])),
    );
    selectText(selected.editor, "Two");
    expect(selected.editor.commands.applyListStyle(null)).toBe(true);
    const range = selected.editor.state.selection;
    expect(selected.editor.state.doc.textBetween(range.from, range.to)).toBe(
      "Two",
    );
    expect(range.$from.parent.textContent).toBe("Two");

    const caret = mount(
      doc(list("bulletList", [item(paragraph("One")), item(paragraph("Two"))])),
    );
    caret.editor.commands.setTextSelection(
      textRange(caret.editor, "One").from + 1,
    );
    expect(caret.editor.commands.applyListStyle(null)).toBe(true);
    const collapsed = caret.editor.state.selection;
    expect(collapsed.empty).toBe(true);
    expect(collapsed.$from.parent.textContent).toBe("One");
    expect(collapsed.$from.parentOffset).toBe(1);
  });
});

describe("ListStyleExtension marker decorations and Tab behavior", () => {
  it("marks list items whose entire first paragraph is bold, italic, and/or underlined", () => {
    const { editor, element } = mount(
      doc(
        list("bulletList", [
          item(paragraph("All bold", ["bold"])),
          item(paragraph("All three", ["bold", "italic", "underline"])),
          item({
            type: "paragraph",
            content: [
              { type: "text", text: "Plain " },
              { type: "text", text: "bold", marks: [{ type: "bold" }] },
            ],
          }),
          item({
            type: "paragraph",
            content: [
              { type: "text", text: " " },
              { type: "text", text: "Space bold", marks: [{ type: "bold" }] },
            ],
          }),
          item(
            paragraph("First bold", ["bold"]),
            paragraph("Second italic", ["italic"]),
          ),
          item(paragraph(), paragraph("Second bold", ["bold"])),
        ]),
      ),
    );

    expect(
      [...element.querySelectorAll("li")].map((node) => node.className),
    ).toEqual([
      "sd-list-marker-bold",
      "sd-list-marker-bold sd-list-marker-italic sd-list-marker-underline",
      "",
      "sd-list-marker-bold",
      "sd-list-marker-bold",
      "",
    ]);

    selectText(editor, "Plain ");
    editor.commands.toggleBold();
    let items = [...element.querySelectorAll("li")];
    expect(items[2]?.className).toBe("sd-list-marker-bold");

    selectText(editor, "Plain ");
    editor.commands.toggleBold();
    items = [...element.querySelectorAll("li")];
    expect(items[2]?.className).toBe("");
  });

  it("keeps Tab/Shift-Tab sink and lift working and updates depth cycling", async () => {
    const user = userEvent.setup();
    const { editor, element } = mount(
      doc(
        list("bulletList", [
          item(paragraph("First")),
          item(paragraph("Second")),
        ]),
      ),
    );
    selectText(editor, "Second");
    editor.commands.focus();
    element.querySelector<HTMLElement>(".tiptap")?.focus();

    await user.keyboard("{Tab}");
    expect(canonical(editor)).toMatchObject({
      content: [
        {
          type: "bulletList",
          content: [
            item(
              paragraph("First"),
              list("bulletList", [item(paragraph("Second"))]),
            ),
          ],
        },
      ],
    });
    let lists = [...element.querySelectorAll("ul")];
    expect(lists).toHaveLength(2);
    expect(lists[0]).toHaveClass("sd-depth-1");
    expect(lists[1]).toHaveClass("sd-depth-2");

    await user.keyboard("{Shift>}{Tab}{/Shift}");
    expect(canonical(editor)).toEqual(
      doc(
        list("bulletList", [
          item(paragraph("First")),
          item(paragraph("Second")),
        ]),
      ),
    );
    lists = [...element.querySelectorAll("ul")];
    expect(lists).toHaveLength(1);
    expect(lists[0]).toHaveClass("sd-depth-1");
  });
});

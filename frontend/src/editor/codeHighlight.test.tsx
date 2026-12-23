import { Editor } from "@tiptap/core";
import type { Transaction } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import { render, screen } from "@testing-library/react";
import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { api } from "../api/client";
import type { HighlightResponse } from "../api/types";
import { ScriptoriumCodeBlock } from "./codeBlockExtension";
import {
  HIGHLIGHT_DEBOUNCE_MS,
  HIGHLIGHT_MAX_CODE_CHARS,
  codeHighlightPluginKey,
} from "./codeHighlight";
import { EditorSurface } from "./EditorSurface";

const PRINT_TOKENS = [
  { text: "print", class: "nb" },
  { text: "(", class: "p" },
  { text: "'", class: "s1" },
  { text: "ok", class: "s1" },
  { text: "'", class: "s1" },
  { text: ")", class: "p" },
];

function codeBlockDocument(language: string | null, code: string) {
  return {
    type: "doc",
    content: [
      {
        type: "codeBlock",
        ...(language === null ? {} : { attrs: { language } }),
        content: code ? [{ type: "text", text: code }] : [],
      },
      {
        type: "paragraph",
      },
    ],
  };
}

function renderEditor({
  initialContent,
  canEdit = true,
  onChange = vi.fn(),
  onDirtyChange = vi.fn(),
}: {
  initialContent: unknown;
  canEdit?: boolean;
  onChange?: (json: unknown) => void;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  render(
    <EditorSurface
      initialContent={initialContent}
      canEdit={canEdit}
      saving={false}
      onSave={vi.fn()}
      onChange={onChange}
      onDirtyChange={onDirtyChange}
      onUploadImage={vi.fn()}
    />,
  );
  return { onChange, onDirtyChange };
}

function mountEditor(content: unknown) {
  const element = document.createElement("div");
  document.body.appendChild(element);
  let editor!: Editor;
  act(() => {
    editor = new Editor({
      element,
      extensions: [
        StarterKit.configure({ codeBlock: false }),
        ScriptoriumCodeBlock,
      ],
      content: content as never,
    });
  });
  return {
    editor,
    cleanup() {
      act(() => {
        editor.destroy();
      });
      element.remove();
    },
  };
}

async function flushHighlight(delay = HIGHLIGHT_DEBOUNCE_MS) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(delay);
  });
}

function codeTextSpans(): HTMLElement[] {
  return [
    ...(document.querySelectorAll<HTMLElement>(".sd-cb pre code span") ?? []),
  ];
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("live code-block highlighting", () => {
  it("highlights on load without changing canonical JSON or dirty state", async () => {
    vi.useFakeTimers();
    const highlight = vi.spyOn(api, "highlightCode").mockResolvedValue({
      language: "python",
      tokens: PRINT_TOKENS,
    });
    const onChange = vi.fn();
    const onDirtyChange = vi.fn();
    renderEditor({
      initialContent: codeBlockDocument("python", "print('ok')"),
      onChange,
      onDirtyChange,
    });

    expect(highlight).not.toHaveBeenCalled();
    await flushHighlight();

    expect(highlight).toHaveBeenCalledWith("python", "print('ok')");
    const code = document.querySelector<HTMLElement>(".sd-cb pre code");
    expect(code?.textContent).toBe("print('ok')");
    expect(
      codeTextSpans()
        .map((span) => span.textContent)
        .join(""),
    ).toBe("print('ok')");
    expect(document.querySelector(".sd-cb pre code span.nb")?.textContent).toBe(
      "print",
    );
    expect(onChange).not.toHaveBeenCalled();
    expect(onDirtyChange).not.toHaveBeenCalled();
  });

  it("highlights read-only documents", async () => {
    vi.useFakeTimers();
    const highlight = vi.spyOn(api, "highlightCode").mockResolvedValue({
      language: "python",
      tokens: PRINT_TOKENS,
    });
    renderEditor({
      initialContent: codeBlockDocument("python", "print('ok')"),
      canEdit: false,
    });

    await flushHighlight();

    expect(highlight).toHaveBeenCalledWith("python", "print('ok')");
    expect(document.querySelector(".sd-cb pre code span.nb")?.textContent).toBe(
      "print",
    );
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
  });

  it("re-highlights after language changes and clears highlighting for Code", async () => {
    vi.useFakeTimers();
    const highlight = vi
      .spyOn(api, "highlightCode")
      .mockImplementation(async (language) => ({
        language,
        tokens:
          language === "rust"
            ? [
                { text: "fn", class: "k" },
                { text: " ", class: null },
                { text: "main", class: "nf" },
              ]
            : [
                { text: "fn", class: "n" },
                { text: " ", class: null },
                { text: "main", class: "n" },
              ],
      }));
    const mounted = mountEditor(codeBlockDocument("python", "fn main"));
    try {
      await flushHighlight();
      expect(
        document.querySelector(".sd-cb pre code span.n")?.textContent,
      ).toBe("fn");

      await act(async () => {
        mounted.editor.view.dispatch(
          mounted.editor.state.tr.setNodeMarkup(0, undefined, {
            language: "rust",
          }),
        );
      });
      await flushHighlight();

      expect(highlight).toHaveBeenCalledWith("rust", "fn main");
      expect(
        document.querySelector(".sd-cb pre code span.k")?.textContent,
      ).toBe("fn");
      expect(
        document.querySelector(".sd-cb pre code span.nf")?.textContent,
      ).toBe("main");
      expect(document.querySelector(".sd-cb pre code span.n")).toBeNull();

      await act(async () => {
        mounted.editor.view.dispatch(
          mounted.editor.state.tr.setNodeMarkup(0, undefined, {
            language: null,
          }),
        );
      });
      await flushHighlight();
      expect(codeTextSpans()).toEqual([]);
      expect(highlight).toHaveBeenCalledTimes(2);
    } finally {
      mounted.cleanup();
    }
  });

  it("does not request highlighting for Code blocks or oversized code", async () => {
    vi.useFakeTimers();
    const highlight = vi.spyOn(api, "highlightCode").mockResolvedValue({
      language: "python",
      tokens: [],
    });
    const unlabelled = mountEditor(codeBlockDocument(null, "plain text"));
    try {
      await flushHighlight();
      expect(highlight).not.toHaveBeenCalled();
      expect(codeTextSpans()).toEqual([]);
    } finally {
      unlabelled.cleanup();
    }

    const oversized = mountEditor(
      codeBlockDocument("python", "a".repeat(HIGHLIGHT_MAX_CODE_CHARS + 1)),
    );
    try {
      await flushHighlight();
      expect(highlight).not.toHaveBeenCalled();
      expect(codeTextSpans()).toEqual([]);
      expect(document.querySelector(".sd-cb pre code")?.textContent).toBe(
        "a".repeat(HIGHLIGHT_MAX_CODE_CHARS + 1),
      );
    } finally {
      oversized.cleanup();
    }
  });

  it("debounces rapid edits into one request for the latest code", async () => {
    vi.useFakeTimers();
    const highlight = vi.spyOn(api, "highlightCode").mockResolvedValue({
      language: "python",
      tokens: [
        { text: "x", class: "n" },
        { text: " = ", class: null },
        { text: "2", class: "mi" },
      ],
    });
    const mounted = mountEditor(codeBlockDocument("python", "x = 1"));
    try {
      await act(async () => {
        mounted.editor.view.dispatch(
          mounted.editor.state.tr.insertText("9", 6, 6),
        );
      });
      await act(async () => {
        mounted.editor.view.dispatch(
          mounted.editor.state.tr.insertText("2", 5, 7),
        );
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(HIGHLIGHT_DEBOUNCE_MS - 1);
      });
      expect(highlight).not.toHaveBeenCalled();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(1);
      });
      expect(highlight).toHaveBeenCalledTimes(1);
      expect(highlight).toHaveBeenCalledWith("python", "x = 2");
      expect(
        document.querySelector(".sd-cb pre code span.mi")?.textContent,
      ).toBe("2");
    } finally {
      mounted.cleanup();
    }
  });

  it("ignores stale out-of-order responses", async () => {
    vi.useFakeTimers();
    let resolveFirst: (response: HighlightResponse) => void = () => {};
    let resolveSecond: (response: HighlightResponse) => void = () => {};
    let calls = 0;
    const highlight = vi.spyOn(api, "highlightCode").mockImplementation(
      () =>
        new Promise<HighlightResponse>((resolve) => {
          calls += 1;
          if (calls === 1) resolveFirst = resolve;
          else resolveSecond = resolve;
        }),
    );
    const mounted = mountEditor(codeBlockDocument("python", "x = 1"));
    try {
      await flushHighlight();
      expect(highlight).toHaveBeenCalledTimes(1);

      await act(async () => {
        mounted.editor.view.dispatch(
          mounted.editor.state.tr.insertText("2", 5, 6),
        );
      });
      await flushHighlight();
      expect(highlight).toHaveBeenCalledTimes(2);
      expect(highlight).toHaveBeenLastCalledWith("python", "x = 2");

      await act(async () => {
        resolveSecond({
          language: "python",
          tokens: [
            { text: "x", class: "n" },
            { text: " = ", class: null },
            { text: "2", class: "mi" },
          ],
        });
        await Promise.resolve();
      });
      expect(
        document.querySelector(".sd-cb pre code span.mi")?.textContent,
      ).toBe("2");

      await act(async () => {
        resolveFirst({
          language: "python",
          tokens: [
            { text: "x", class: "n" },
            { text: " = ", class: null },
            { text: "1", class: "mi" },
          ],
        });
        await Promise.resolve();
      });
      expect(
        document.querySelector(".sd-cb pre code span.mi")?.textContent,
      ).toBe("2");
    } finally {
      mounted.cleanup();
    }
  });

  it("falls back to plain text on request failure or mismatched tokens", async () => {
    vi.useFakeTimers();
    const highlight = vi
      .spyOn(api, "highlightCode")
      .mockRejectedValueOnce(new Error("network unavailable"));
    const mounted = mountEditor(codeBlockDocument("python", "print('ok')"));
    try {
      await flushHighlight();
      expect(highlight).toHaveBeenCalledTimes(1);
      expect(codeTextSpans()).toEqual([]);

      highlight.mockResolvedValueOnce({
        language: "python",
        tokens: [{ text: "wrong", class: "k" }],
      });
      await act(async () => {
        mounted.editor.view.dispatch(
          mounted.editor.state.tr.insertText("!", 1 + 11),
        );
      });
      await flushHighlight();
      expect(highlight).toHaveBeenCalledTimes(2);
      expect(codeTextSpans()).toEqual([]);
      expect(document.querySelector(".sd-cb pre code")?.textContent).toBe(
        "print('ok')!",
      );
    } finally {
      mounted.cleanup();
    }
  });

  it("keeps canonical JSON and selection intact with meta-only updates", async () => {
    vi.useFakeTimers();
    const highlight = vi.spyOn(api, "highlightCode").mockResolvedValue({
      language: "python",
      tokens: PRINT_TOKENS,
    });
    const mounted = mountEditor(codeBlockDocument("python", "print('ok')"));
    try {
      mounted.editor.commands.setTextSelection({ from: 2, to: 5 });
      const transactions: Array<{
        docChanged: boolean;
        meta: unknown;
      }> = [];
      const onTransaction = ({ transaction }: { transaction: Transaction }) => {
        transactions.push({
          docChanged: transaction.docChanged,
          meta: transaction.getMeta(codeHighlightPluginKey),
        });
      };
      const onUpdate = vi.fn();
      mounted.editor.on("transaction", onTransaction);
      mounted.editor.on("update", onUpdate);

      await flushHighlight();

      expect(highlight).toHaveBeenCalledWith("python", "print('ok')");
      expect(
        document.querySelector(".sd-cb pre code span.nb")?.textContent,
      ).toBe("print");
      expect(onUpdate).not.toHaveBeenCalled();
      expect(transactions.length).toBeGreaterThan(0);
      for (const entry of transactions) {
        expect(entry.docChanged).toBe(false);
        expect(entry.meta).toMatchObject({ type: "set-block" });
      }
      expect(mounted.editor.state.selection.from).toBe(2);
      expect(mounted.editor.state.selection.to).toBe(5);
      const json = mounted.editor.getJSON();
      const codeBlock = json.content?.find((node) => node.type === "codeBlock");
      expect(codeBlock?.attrs).toEqual({ language: "python" });
      expect(codeBlock?.content).toEqual([
        { type: "text", text: "print('ok')" },
      ]);
    } finally {
      mounted.cleanup();
    }
  });

  it("applies multi-class Pygments token classes to a decoration", async () => {
    vi.useFakeTimers();
    vi.spyOn(api, "highlightCode").mockResolvedValue({
      language: "yaml",
      tokens: [
        { text: "a", class: "n" },
        { text: ": ", class: null },
        { text: "1", class: "l l-Scalar l-Scalar-Plain" },
      ],
    });
    const mounted = mountEditor(codeBlockDocument("yaml", "a: 1"));
    try {
      await flushHighlight();
      const scalar = document.querySelector<HTMLElement>(
        ".sd-cb pre code span.l",
      );
      expect(scalar?.textContent).toBe("1");
      expect(scalar).toHaveClass("l", "l-Scalar", "l-Scalar-Plain");
    } finally {
      mounted.cleanup();
    }
  });

  it("cancels pending highlight work when the editor is destroyed", async () => {
    vi.useFakeTimers();
    const highlight = vi.spyOn(api, "highlightCode").mockResolvedValue({
      language: "python",
      tokens: PRINT_TOKENS,
    });
    const mounted = mountEditor(codeBlockDocument("python", "print('ok')"));
    mounted.cleanup();
    await flushHighlight();
    expect(highlight).not.toHaveBeenCalled();
  });

  it("does not record decoration updates in undo history", async () => {
    vi.useFakeTimers();
    vi.spyOn(api, "highlightCode").mockImplementation(
      async (language, code) => ({
        language,
        tokens: [{ text: code, class: "n" }],
      }),
    );
    const mounted = mountEditor(codeBlockDocument("python", "x = 1"));
    try {
      await act(async () => {
        mounted.editor.view.dispatch(
          mounted.editor.state.tr.insertText("2", 5, 6),
        );
      });
      await flushHighlight();
      expect(mounted.editor.state.doc.textContent).toContain("x = 2");
      expect(
        document.querySelector(".sd-cb pre code span.n")?.textContent,
      ).toBe("x = 2");

      await act(async () => {
        mounted.editor.commands.undo();
      });
      expect(mounted.editor.state.doc.textContent).toContain("x = 1");

      await act(async () => {
        mounted.editor.commands.redo();
      });
      expect(mounted.editor.state.doc.textContent).toContain("x = 2");
    } finally {
      mounted.cleanup();
    }
  });
});

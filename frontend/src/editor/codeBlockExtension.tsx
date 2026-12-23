import * as Popover from "@radix-ui/react-popover";
import {
  CodeBlock,
  backtickInputRegex,
  tildeInputRegex,
} from "@tiptap/extension-code-block";
import {
  textblockTypeInputRule,
  type NodeViewRenderer,
  type NodeViewRendererProps,
} from "@tiptap/core";
import { createRoot } from "react-dom/client";
import { useEffect, useId, useMemo, useRef, useState } from "react";

import { createCodeHighlightPlugin } from "./codeHighlight";
import {
  CODE_LANGUAGE_OPTIONS,
  codeLanguageLabel,
  filterCodeLanguageOptions,
  isCodeLanguage,
  normalizeSourceLanguage,
  type CodeLanguageId,
  type CodeLanguageOption,
} from "./codeLanguages";

const COPY_ICON_TIMEOUT_MS = 1600;

function CodeIcon() {
  return (
    <svg
      className="sd-icon"
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M7 8l-4 4l4 4" />
      <path d="M17 8l4 4l-4 4" />
      <path d="M14 4l-4 16" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg
      className="sd-icon"
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M7 7m0 2.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667z" />
      <path d="M4.012 16.737a2.005 2.005 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      className="sd-icon"
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12l5 5l10 -10" />
    </svg>
  );
}

function fallbackCopy(text: string) {
  const scratch = document.createElement("textarea");
  scratch.value = text;
  scratch.setAttribute("readonly", "");
  scratch.style.position = "absolute";
  scratch.style.left = "-9999px";
  document.body.appendChild(scratch);
  scratch.select();
  try {
    if (typeof document.execCommand === "function") {
      document.execCommand("copy");
    }
  } catch {
    // Clipboard permission is unavailable; leave the UI state untouched.
  } finally {
    scratch.remove();
  }
}

function copyText(text: string, onSuccess: () => void) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard
      .writeText(text)
      .then(onSuccess)
      .catch(() => {
        fallbackCopy(text);
        onSuccess();
      });
  } else {
    fallbackCopy(text);
    onSuccess();
  }
}

function optionMatchesLanguage(
  option: CodeLanguageOption,
  language: string | null,
): boolean {
  if (option.id === null) {
    return language === null || language === "";
  }
  return isCodeLanguage(language) && option.id === language;
}

function CodeBlockHeader({
  language,
  editable,
  getCopyText,
  onLanguageChange,
  onRequestEditorFocus,
}: {
  language: string | null;
  editable: boolean;
  getCopyText: () => string;
  onLanguageChange: (language: CodeLanguageId | null) => void;
  onRequestEditorFocus: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const listboxId = `code-lang-list-${rawId}`;

  const label = codeLanguageLabel(language);
  const filtered = useMemo(() => filterCodeLanguageOptions(query), [query]);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== null) {
        window.clearTimeout(copyTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    const currentIndex = CODE_LANGUAGE_OPTIONS.findIndex((option) =>
      optionMatchesLanguage(option, language),
    );
    setActiveIndex(currentIndex >= 0 ? currentIndex : 0);
    inputRef.current?.focus();
  }, [open, language]);

  useEffect(() => {
    if (!open) return;
    setActiveIndex((index) =>
      Math.min(index, Math.max(filtered.length - 1, 0)),
    );
  }, [filtered.length, open]);

  const handleCopy = () => {
    copyText(getCopyText(), () => {
      setCopied(true);
      if (copyTimer.current !== null) {
        window.clearTimeout(copyTimer.current);
      }
      copyTimer.current = window.setTimeout(() => {
        setCopied(false);
        copyTimer.current = null;
      }, COPY_ICON_TIMEOUT_MS);
    });
  };

  const chooseLanguage = (next: CodeLanguageId | null) => {
    setOpen(false);
    onLanguageChange(next);
  };

  const activeOption = filtered[activeIndex];
  const activeOptionId =
    open && activeOption ? `${listboxId}-option-${activeIndex}` : undefined;

  const languageBadge = editable ? (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          className="sd-cb-lang code-lang-trigger"
          aria-label={`Code block language: ${label}`}
          title={`Code block language: ${label}`}
          aria-haspopup="listbox"
        >
          <CodeIcon />
          <span>{label}</span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="code-lang-popover"
          align="start"
          sideOffset={4}
          aria-label="Code block language"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            inputRef.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            onRequestEditorFocus();
          }}
        >
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label="Search languages"
            aria-controls={listboxId}
            aria-expanded="true"
            aria-autocomplete="list"
            aria-activedescendant={activeOptionId}
            className="code-lang-search"
            placeholder="Search languages…"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                if (!filtered.length) return;
                setActiveIndex((index) => (index + 1) % filtered.length);
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                if (!filtered.length) return;
                setActiveIndex(
                  (index) => (index - 1 + filtered.length) % filtered.length,
                );
              } else if (event.key === "Home") {
                event.preventDefault();
                setActiveIndex(0);
              } else if (event.key === "End") {
                event.preventDefault();
                setActiveIndex(Math.max(filtered.length - 1, 0));
              } else if (event.key === "Enter") {
                event.preventDefault();
                const option = filtered[activeIndex];
                if (option) chooseLanguage(option.id);
              } else if (event.key === "Escape") {
                event.preventDefault();
                setOpen(false);
              }
            }}
          />
          <ul
            id={listboxId}
            role="listbox"
            aria-label="Languages"
            className="code-lang-list"
          >
            {filtered.map((option, index) => {
              const selected = optionMatchesLanguage(option, language);
              const optionId = `${listboxId}-option-${index}`;
              return (
                <li
                  key={option.id ?? "code"}
                  id={optionId}
                  role="option"
                  aria-selected={selected}
                  data-active={index === activeIndex ? "true" : "false"}
                  className="code-lang-option"
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => chooseLanguage(option.id)}
                >
                  <span>{option.label}</span>
                  {selected ? <CheckIcon /> : null}
                </li>
              );
            })}
          </ul>
          {filtered.length === 0 ? (
            <div className="code-lang-empty" role="status">
              No languages found.
            </div>
          ) : null}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  ) : (
    <span className="sd-cb-lang">
      <CodeIcon />
      <span>{label}</span>
    </span>
  );

  return (
    <>
      {languageBadge}
      <button
        type="button"
        className={`sd-copy ${copied ? "sd-copied" : ""}`.trim()}
        aria-label="Copy code"
        title="Copy code"
        onClick={handleCopy}
      >
        {copied ? <CheckIcon /> : <CopyIcon />}
      </button>
    </>
  );
}

function rawLanguage(node: NodeViewRendererProps["node"]): string | null {
  const value = node.attrs.language;
  return typeof value === "string" && value !== "" ? value : null;
}

const createCodeBlockNodeView: NodeViewRenderer = ({
  node,
  editor,
  getPos,
}: NodeViewRendererProps) => {
  let currentNode = node;
  let destroyed = false;
  const editable = editor.isEditable;
  const dom = document.createElement("div");
  dom.className = "sd-cb code-block";
  const head = document.createElement("div");
  head.className = "sd-cb-head";
  head.setAttribute("contenteditable", "false");
  const pre = document.createElement("pre");
  const code = document.createElement("code");
  pre.appendChild(code);
  dom.append(head, pre);

  const root = createRoot(head);

  const applyLanguage = (nextLanguage: CodeLanguageId | null) => {
    if (!editable) return;
    const pos = getPos();
    if (typeof pos !== "number") return;
    const target = editor.state.doc.nodeAt(pos);
    if (!target || target.type.name !== "codeBlock") return;
    if (target.attrs.language === nextLanguage) return;
    const tr = editor.state.tr.setNodeMarkup(pos, undefined, {
      ...target.attrs,
      language: nextLanguage,
    });
    editor.view.dispatch(tr);
  };

  const focusEditor = () => {
    if (editor.isDestroyed) return;
    editor.commands.focus();
  };

  const renderHeader = () => {
    if (destroyed) return;
    root.render(
      <CodeBlockHeader
        language={rawLanguage(currentNode)}
        editable={editable}
        getCopyText={() => currentNode.textContent}
        onLanguageChange={applyLanguage}
        onRequestEditorFocus={focusEditor}
      />,
    );
  };

  renderHeader();

  return {
    dom,
    contentDOM: code,
    update(nextNode) {
      if (nextNode.type.name !== "codeBlock") return false;
      const previousLanguage = rawLanguage(currentNode);
      currentNode = nextNode;
      if (rawLanguage(currentNode) !== previousLanguage) {
        renderHeader();
      }
      return true;
    },
    stopEvent(event) {
      const target = event.target;
      if (!(target instanceof globalThis.Node)) return false;
      return head.contains(target);
    },
    ignoreMutation(mutation) {
      if (mutation.type === "selection") return false;
      const target = mutation.target;
      if (!(target instanceof globalThis.Node)) return false;
      if (head.contains(target)) return true;
      return !code.contains(target);
    },
    destroy() {
      destroyed = true;
      queueMicrotask(() => root.unmount());
    },
  };
};

export const ScriptoriumCodeBlock = CodeBlock.extend({
  addNodeView() {
    return createCodeBlockNodeView;
  },
  addProseMirrorPlugins() {
    return [createCodeHighlightPlugin()];
  },
  addInputRules() {
    return [
      textblockTypeInputRule({
        find: backtickInputRegex,
        type: this.type,
        getAttributes: (match) => ({
          language: normalizeSourceLanguage(match[1]),
        }),
      }),
      textblockTypeInputRule({
        find: tildeInputRegex,
        type: this.type,
        getAttributes: (match) => ({
          language: normalizeSourceLanguage(match[1]),
        }),
      }),
    ];
  },
});

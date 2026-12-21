import {
  Node,
  type NodeViewRenderer,
  type NodeViewRendererProps,
} from "@tiptap/core";

import {
  ADMONITION_TITLE_REQUIRED,
  displayAdmonitionTitle,
  isAdmonitionKind,
} from "./admonitions";

function titleInputValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

const createAdmonitionNodeView: NodeViewRenderer = ({
  node,
  editor,
  getPos,
}: NodeViewRendererProps) => {
  let currentNode = node;
  const editable = editor.isEditable;
  const dom = document.createElement("div");
  const titleRow = document.createElement("div");
  titleRow.className = "admonition-title";
  titleRow.contentEditable = "false";
  const body = document.createElement("div");
  body.className = "admonition-body";
  dom.append(titleRow, body);

  let titleInput: HTMLInputElement | null = null;
  let titleError: HTMLDivElement | null = null;
  let titleText: HTMLSpanElement | null = null;
  let titleMode: "static" | "input" | null = null;

  const setTitleError = (visible: boolean) => {
    if (!titleInput || !titleError) return;
    titleError.hidden = !visible;
    titleInput.setAttribute("aria-invalid", visible ? "true" : "false");
  };

  const dispatchTitle = (title: string) => {
    if (!editable) return;
    const pos = getPos();
    if (typeof pos !== "number") return;
    const target = editor.state.doc.nodeAt(pos);
    if (!target || target.type.name !== "admonition") return;
    if (target.attrs.title === title) return;
    const tr = editor.state.tr.setNodeMarkup(pos, undefined, {
      ...target.attrs,
      title,
    });
    editor.view.dispatch(tr);
  };

  const ensureTitleInput = () => {
    if (titleInput) return;
    const input = document.createElement("input");
    input.type = "text";
    input.className = "admonition-title-input";
    input.setAttribute("aria-label", "Admonition title");
    input.setAttribute("aria-invalid", "false");
    input.addEventListener("input", () => {
      const sanitized = input.value.replace(/[\r\n]+/g, " ");
      if (sanitized !== input.value) input.value = sanitized;
      const trimmed = sanitized.trim();
      if (!trimmed) {
        setTitleError(true);
        return;
      }
      setTitleError(false);
      dispatchTitle(trimmed);
    });
    input.addEventListener("blur", () => {
      const sanitized = input.value.replace(/[\r\n]+/g, " ");
      const trimmed = sanitized.trim();
      if (!trimmed) {
        input.value = displayAdmonitionTitle(
          "admonition",
          currentNode.attrs.title,
        );
        setTitleError(false);
        return;
      }
      if (trimmed !== input.value) input.value = trimmed;
      setTitleError(false);
      dispatchTitle(trimmed);
    });
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        input.blur();
      }
    });
    titleInput = input;

    const error = document.createElement("div");
    error.className = "admonition-title-error";
    error.setAttribute("role", "alert");
    error.textContent = ADMONITION_TITLE_REQUIRED;
    error.hidden = true;
    titleError = error;
  };

  const syncDom = () => {
    const rawKind =
      typeof currentNode.attrs.kind === "string" ? currentNode.attrs.kind : "";
    const kind = isAdmonitionKind(rawKind) ? rawKind : "note";
    dom.className = kind === "admonition" ? "admonition" : `admonition ${kind}`;
    dom.setAttribute("data-admonition-kind", kind);

    const generic = kind === "admonition";
    if (editable && generic) {
      ensureTitleInput();
      if (titleInput && titleMode !== "input") {
        titleRow.replaceChildren(titleInput);
        if (titleError) dom.insertBefore(titleError, body);
        titleMode = "input";
      }
      if (titleInput) {
        const value = titleInputValue(currentNode.attrs.title);
        if (
          document.activeElement !== titleInput &&
          titleInput.value !== value
        ) {
          titleInput.value = value;
        }
        setTitleError(!titleInput.value.trim());
      }
      return;
    }

    if (titleError?.parentElement === dom) titleError.remove();
    if (!titleText || titleMode !== "static") {
      titleText = document.createElement("span");
      titleText.className = "admonition-title-text";
      titleRow.replaceChildren(titleText);
      titleMode = "static";
    }
    titleText.textContent = displayAdmonitionTitle(
      kind,
      currentNode.attrs.title,
    );
  };

  syncDom();

  return {
    dom,
    contentDOM: body,
    update(nextNode) {
      if (nextNode.type.name !== "admonition") return false;
      currentNode = nextNode;
      syncDom();
      return true;
    },
    stopEvent(event) {
      const target = event.target;
      if (!(target instanceof globalThis.Node)) return false;
      if (titleRow.contains(target)) return true;
      return titleError?.contains(target) ?? false;
    },
    ignoreMutation(mutation) {
      if (mutation.type === "selection") return false;
      const target = mutation.target;
      if (titleRow.contains(target)) return true;
      if (titleError?.contains(target)) return true;
      return !body.contains(target);
    },
  };
};

export const Admonition = Node.create({
  name: "admonition",
  group: "block",
  content: "block+",
  defining: true,
  addAttributes() {
    return {
      kind: {
        default: "note",
        parseHTML: (element) => {
          const value = element.getAttribute("data-admonition-kind");
          return isAdmonitionKind(value) ? value : "note";
        },
        renderHTML: () => ({}),
      },
      title: {
        default: null,
        parseHTML: (element) =>
          element.getAttribute("data-admonition-title") || null,
        renderHTML: () => ({}),
      },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-admonition-kind]" }];
  },
  renderHTML({ node, HTMLAttributes }) {
    const rawKind =
      typeof node.attrs.kind === "string" ? node.attrs.kind : "note";
    const kind = isAdmonitionKind(rawKind) ? rawKind : "note";
    const attrs: Record<string, unknown> = {
      ...HTMLAttributes,
      class: kind === "admonition" ? "admonition" : `admonition ${kind}`,
      "data-admonition-kind": kind,
    };
    if (kind === "admonition") {
      attrs["data-admonition-title"] = titleInputValue(node.attrs.title).trim();
    }
    return ["div", attrs, 0];
  },
  addNodeView() {
    return createAdmonitionNodeView;
  },
});

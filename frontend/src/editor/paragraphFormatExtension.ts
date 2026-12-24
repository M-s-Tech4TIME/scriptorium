import { Extension, type Editor } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { EditorState } from "@tiptap/pm/state";

import {
  PARAGRAPH_FORMAT_ATTRS,
  adjustIndentStart,
  paragraphFormatAttrFromElement,
  paragraphFormatClass,
  type ParagraphFormatAttr,
  type ParagraphFormatValues,
} from "./paragraphFormat";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    paragraphFormat: {
      /** Set or clear canonical formatting attrs on selected paragraphs/headings. */
      setParagraphFormat: (attrs: ParagraphFormatValues) => ReturnType;
      /** Clear indentation, spacing, and line-height (alignment untouched). */
      resetParagraphFormat: () => ReturnType;
      /** Adjust each selected block's indentStart by delta, clamped 0–6rem. */
      adjustParagraphIndent: (delta: number) => ReturnType;
    };
  }
}

const FORMAT_TYPES = ["heading", "paragraph"] as const;

export interface SelectedParagraphBlock {
  pos: number;
  node: ProseMirrorNode;
}

function isFormatBlock(node: ProseMirrorNode): boolean {
  return node.type.name === "paragraph" || node.type.name === "heading";
}

function collectSelectedBlocks(state: EditorState): SelectedParagraphBlock[] {
  const { doc, selection } = state;
  const found = new Map<number, ProseMirrorNode>();
  for (const range of selection.ranges) {
    const from = range.$from.pos;
    const to = range.$to.pos;
    if (from === to) {
      for (let depth = range.$from.depth; depth > 0; depth -= 1) {
        const node = range.$from.node(depth);
        if (isFormatBlock(node)) {
          found.set(range.$from.before(depth), node);
          break;
        }
      }
      continue;
    }
    for (const endpoint of [range.$from, range.$to]) {
      for (let depth = endpoint.depth; depth > 0; depth -= 1) {
        const node = endpoint.node(depth);
        if (isFormatBlock(node)) {
          found.set(endpoint.before(depth), node);
          break;
        }
      }
    }
    doc.nodesBetween(from, to, (node, pos) => {
      if (!isFormatBlock(node)) return true;
      found.set(pos, node);
      return false;
    });
  }
  return [...found.entries()]
    .sort(([left], [right]) => left - right)
    .map(([pos, node]) => ({ pos, node }));
}

/** Selected paragraph/heading blocks (used by toolbar arms and dialog). */
export function selectedParagraphBlocks(
  editor: Editor,
): SelectedParagraphBlock[] {
  return collectSelectedBlocks(editor.state);
}

function attributeConfig(attr: ParagraphFormatAttr) {
  return {
    default: null,
    parseHTML: (element: HTMLElement) =>
      paragraphFormatAttrFromElement(element, attr),
    renderHTML: (attributes: Record<string, unknown>) => {
      const className = paragraphFormatClass(attr, attributes[attr]);
      return className ? { class: className } : {};
    },
  };
}

function applyFormatAttrs(
  tr: EditorState["tr"],
  entries: SelectedParagraphBlock[],
  updates: ParagraphFormatValues,
): boolean {
  let changed = false;
  for (const entry of entries) {
    const nextAttrs: Record<string, unknown> = { ...entry.node.attrs };
    let nodeChanged = false;
    for (const attr of PARAGRAPH_FORMAT_ATTRS) {
      if (!(attr in updates)) continue;
      const requested = updates[attr] ?? null;
      const current = nextAttrs[attr] ?? null;
      if (requested === current) continue;
      nextAttrs[attr] = requested;
      nodeChanged = true;
    }
    if (nodeChanged) {
      tr.setNodeMarkup(entry.pos, undefined, nextAttrs);
      changed = true;
    }
  }
  return changed;
}

export const ParagraphFormatExtension = Extension.create({
  name: "paragraphFormat",

  addGlobalAttributes() {
    return [
      {
        types: [...FORMAT_TYPES],
        attributes: {
          indentStart: attributeConfig("indentStart"),
          indentEnd: attributeConfig("indentEnd"),
          textIndent: attributeConfig("textIndent"),
          spaceBefore: attributeConfig("spaceBefore"),
          spaceAfter: attributeConfig("spaceAfter"),
          lineHeight: attributeConfig("lineHeight"),
        },
      },
    ];
  },

  addCommands() {
    return {
      setParagraphFormat:
        (attrs) =>
        ({ tr, state }) => {
          const entries = collectSelectedBlocks(state);
          if (!entries.length) return false;
          return applyFormatAttrs(tr, entries, attrs);
        },
      resetParagraphFormat:
        () =>
        ({ tr, state }) => {
          const entries = collectSelectedBlocks(state);
          if (!entries.length) return false;
          const cleared: ParagraphFormatValues = {};
          for (const attr of PARAGRAPH_FORMAT_ATTRS) cleared[attr] = null;
          return applyFormatAttrs(tr, entries, cleared);
        },
      adjustParagraphIndent:
        (delta) =>
        ({ tr, state }) => {
          const entries = collectSelectedBlocks(state);
          if (!entries.length) return false;
          let changed = false;
          for (const entry of entries) {
            const current = entry.node.attrs.indentStart;
            const currentCanonical =
              typeof current === "number" && current !== 0 ? current : null;
            const next = adjustIndentStart(current, delta);
            const nextCanonical = next === 0 ? null : next;
            if (nextCanonical === currentCanonical) continue;
            tr.setNodeMarkup(entry.pos, undefined, {
              ...entry.node.attrs,
              indentStart: nextCanonical,
            });
            changed = true;
          }
          return changed;
        },
    };
  },
});

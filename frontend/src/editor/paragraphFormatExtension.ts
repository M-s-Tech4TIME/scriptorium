import { Extension } from "@tiptap/core";
import type { EditorState } from "@tiptap/pm/state";

import {
  PARAGRAPH_FORMAT_ATTRS,
  adjustIndentStart,
  paragraphFormatAttrFromElement,
  paragraphFormatClass,
  specialIndentValue,
  type ParagraphFormatAttr,
  type ParagraphFormatValues,
  type SpecialIndentKind,
} from "./paragraphFormat";
import {
  collectSelectedBlocks,
  selectedParagraphBlocks,
  type SelectedParagraphBlock,
} from "./selectedBlocks";

export {
  selectedParagraphBlocks,
  type SelectedParagraphBlock,
} from "./selectedBlocks";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    paragraphFormat: {
      /** Set or clear canonical formatting attrs on selected paragraphs/headings. */
      setParagraphFormat: (attrs: ParagraphFormatValues) => ReturnType;
      /** Clear indentation, spacing, and line-height (alignment untouched). */
      resetParagraphFormat: () => ReturnType;
      /** Adjust each selected block's indentStart by delta, clamped 0–6rem. */
      adjustParagraphIndent: (delta: number) => ReturnType;
      /** Apply None/First Line/Hanging special indent to selected blocks. */
      setSpecialIndent: (kind: SpecialIndentKind) => ReturnType;
    };
  }
}

const FORMAT_TYPES = ["heading", "paragraph"] as const;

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
  const effective: ParagraphFormatValues = { ...updates };
  const activeLineAttrs = (
    ["lineHeight", "lineHeightAtLeast", "lineHeightExact"] as const
  ).filter((attr) => attr in effective && effective[attr] != null);
  if (activeLineAttrs.length === 1) {
    for (const attr of [
      "lineHeight",
      "lineHeightAtLeast",
      "lineHeightExact",
    ] as const) {
      if (attr !== activeLineAttrs[0] && !(attr in effective)) {
        effective[attr] = null;
      }
    }
  }
  let changed = false;
  for (const entry of entries) {
    const nextAttrs: Record<string, unknown> = { ...entry.node.attrs };
    let nodeChanged = false;
    for (const attr of PARAGRAPH_FORMAT_ATTRS) {
      if (!(attr in effective)) continue;
      const requested = effective[attr] ?? null;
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
          lineHeightAtLeast: attributeConfig("lineHeightAtLeast"),
          lineHeightExact: attributeConfig("lineHeightExact"),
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
      setSpecialIndent:
        (kind) =>
        ({ tr, state }) => {
          const entries = collectSelectedBlocks(state);
          if (!entries.length) return false;
          let changed = false;
          for (const entry of entries) {
            const current = entry.node.attrs.textIndent;
            const currentCanonical =
              typeof current === "number" && current !== 0 ? current : null;
            const next = specialIndentValue(current, kind);
            const nextCanonical = next === null || next === 0 ? null : next;
            if (nextCanonical === currentCanonical) continue;
            tr.setNodeMarkup(entry.pos, undefined, {
              ...entry.node.attrs,
              textIndent: nextCanonical,
            });
            changed = true;
          }
          return changed;
        },
    };
  },
});

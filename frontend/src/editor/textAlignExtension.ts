import { Extension } from "@tiptap/core";

import { isTextAlign, textAlignClass, type TextAlign } from "./textAlign";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    textAlign: {
      /** Set center/right/justify alignment, or clear for default left. */
      setTextAlign: (alignment: TextAlign) => ReturnType;
      /** Clear the alignment attribute back to the default left. */
      unsetTextAlign: () => ReturnType;
    };
  }
}

const TEXT_ALIGN_TYPES = ["heading", "paragraph"] as const;

export const TextAlignExtension = Extension.create({
  name: "textAlign",

  addGlobalAttributes() {
    return [
      {
        types: [...TEXT_ALIGN_TYPES],
        attributes: {
          textAlign: {
            default: null,
            parseHTML: (element) => {
              for (const value of ["center", "right", "justify"] as const) {
                if (element.classList.contains(`sd-align-${value}`)) {
                  return value;
                }
              }
              if (element.classList.contains("sd-align-left")) return null;
              const value = element.style.textAlign;
              return isTextAlign(value) && value !== "left" ? value : null;
            },
            renderHTML: (attributes) => {
              const className = textAlignClass(attributes.textAlign);
              return className ? { class: className } : {};
            },
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      setTextAlign:
        (alignment) =>
        ({ commands }) => {
          const value = alignment === "left" ? null : alignment;
          return TEXT_ALIGN_TYPES.map((type) =>
            commands.updateAttributes(type, { textAlign: value }),
          ).some(Boolean);
        },
      unsetTextAlign:
        () =>
        ({ commands }) =>
          TEXT_ALIGN_TYPES.map((type) =>
            commands.updateAttributes(type, { textAlign: null }),
          ).some(Boolean),
    };
  },
});

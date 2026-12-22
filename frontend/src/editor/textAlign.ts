export const TEXT_ALIGN_VALUES = [
  "left",
  "center",
  "right",
  "justify",
] as const;

export type TextAlign = (typeof TEXT_ALIGN_VALUES)[number];

const TEXT_ALIGN_CLASSES: Readonly<Record<Exclude<TextAlign, "left">, string>> =
  {
    center: "sd-align-center",
    right: "sd-align-right",
    justify: "sd-align-justify",
  };

export function isTextAlign(value: unknown): value is TextAlign {
  return (
    typeof value === "string" &&
    (TEXT_ALIGN_VALUES as readonly string[]).includes(value)
  );
}

/** Published/editor class for a non-default alignment (left clears it). */
export function textAlignClass(value: unknown): string | null {
  if (value === "center" || value === "right" || value === "justify") {
    return TEXT_ALIGN_CLASSES[value];
  }
  return null;
}

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function canonicalizeNode(node: unknown): unknown {
  if (!isRecord(node)) return node;
  const copy: JsonRecord = { ...node };
  if (Array.isArray(node.content)) {
    copy.content = node.content.map(canonicalizeNode);
  }
  if (node.type === "paragraph" || node.type === "heading") {
    const rawAttrs = isRecord(node.attrs) ? { ...node.attrs } : {};
    const textAlign = rawAttrs.textAlign;
    if (textAlign === null || textAlign === undefined || textAlign === "left") {
      delete rawAttrs.textAlign;
    }
    if (Object.keys(rawAttrs).length === 0) {
      delete copy.attrs;
    } else {
      copy.attrs = rawAttrs;
    }
  }
  return copy;
}

/**
 * Canonical TipTap JSON for saves and `onChange`: paragraph/heading alignment
 * omits `null` and the default `left` value; unknown values are preserved so
 * the server rejects them loudly instead of silently losing data.
 */
export function canonicalizeTextAlign(json: unknown): unknown {
  return canonicalizeNode(json);
}

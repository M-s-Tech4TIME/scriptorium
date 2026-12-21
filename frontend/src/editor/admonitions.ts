export const DEFAULT_ADMONITION_TITLE = "Admonition";
export const ADMONITION_TITLE_REQUIRED = "Enter a title for the admonition.";

export const ADMONITION_TYPES = [
  { kind: "note", label: "Note", fixedTitle: "Note" },
  { kind: "seealso", label: "See also", fixedTitle: "See also" },
  { kind: "tip", label: "Tip", fixedTitle: "Tip" },
  { kind: "hint", label: "Hint", fixedTitle: "Hint" },
  { kind: "important", label: "Important", fixedTitle: "Important" },
  { kind: "attention", label: "Attention", fixedTitle: "Attention" },
  { kind: "caution", label: "Caution", fixedTitle: "Caution" },
  { kind: "warning", label: "Warning", fixedTitle: "Warning" },
  { kind: "danger", label: "Danger", fixedTitle: "Danger" },
  { kind: "error", label: "Error", fixedTitle: "Error" },
  {
    kind: "admonition",
    label: "Custom admonition",
    fixedTitle: null,
  },
] as const;

export type AdmonitionKind = (typeof ADMONITION_TYPES)[number]["kind"];

export function isAdmonitionKind(value: unknown): value is AdmonitionKind {
  return ADMONITION_TYPES.some((entry) => entry.kind === value);
}

export function admonitionType(
  kind: string,
): (typeof ADMONITION_TYPES)[number] | undefined {
  return ADMONITION_TYPES.find((entry) => entry.kind === kind);
}

export function fixedAdmonitionTitle(kind: string): string | null {
  return admonitionType(kind)?.fixedTitle ?? null;
}

export function displayAdmonitionTitle(kind: string, title: unknown): string {
  const fixed = fixedAdmonitionTitle(kind);
  if (fixed !== null) return fixed;
  if (typeof title === "string") {
    const normalized = title.replace(/[\r\n]+/g, " ").trim();
    if (normalized) return normalized;
  }
  return DEFAULT_ADMONITION_TITLE;
}

/**
 * Node attributes for a newly inserted or converted admonition. Typed kinds
 * carry a null placeholder title in ProseMirror's schema; the canonical JSON
 * serializer strips it so typed nodes always emit `{kind}` only.
 */
export function admonitionNodeAttrs(kind: AdmonitionKind): {
  kind: AdmonitionKind;
  title: string | null;
} {
  return kind === "admonition"
    ? { kind, title: DEFAULT_ADMONITION_TITLE }
    : { kind, title: null };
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
  if (node.type === "admonition") {
    const rawAttrs = isRecord(node.attrs) ? node.attrs : {};
    const rawKind = rawAttrs.kind;
    const kind: AdmonitionKind = isAdmonitionKind(rawKind) ? rawKind : "note";
    if (kind === "admonition") {
      copy.attrs = {
        kind,
        title: displayAdmonitionTitle(kind, rawAttrs.title),
      };
    } else {
      copy.attrs = { kind };
    }
  }
  return copy;
}

/**
 * Canonical TipTap JSON for saves and `onChange`: typed admonitions omit the
 * `title` attribute entirely; custom admonitions emit a trimmed title.
 */
export function canonicalizeAdmonitions(json: unknown): unknown {
  return canonicalizeNode(json);
}

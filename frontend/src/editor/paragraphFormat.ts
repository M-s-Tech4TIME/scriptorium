export const PARAGRAPH_FORMAT_ATTRS = [
  "indentStart",
  "indentEnd",
  "textIndent",
  "spaceBefore",
  "spaceAfter",
  "lineHeight",
  "lineHeightAtLeast",
  "lineHeightExact",
] as const;

export type ParagraphFormatAttr = (typeof PARAGRAPH_FORMAT_ATTRS)[number];
export type ParagraphFormatValues = Partial<
  Record<ParagraphFormatAttr, number | null>
>;

export const LINE_SPACING_ATTRS = [
  "lineHeight",
  "lineHeightAtLeast",
  "lineHeightExact",
] as const;
export type LineSpacingAttr = (typeof LINE_SPACING_ATTRS)[number];

export const PARAGRAPH_INDENT_STEP = 0.5;
export const ADDED_SPACE_BEFORE_REM = 1;
export const ADDED_SPACE_AFTER_REM = 1;
export const DEFAULT_SPECIAL_INDENT_REM = 0.5;
export const DEFAULT_LINE_AT_LEAST_REM = 1.5;
export const DEFAULT_LINE_EXACT_REM = 1.5;
export const DEFAULT_LINE_MULTIPLE = 1;
export const LINE_SPACING_PRESETS = [1, 1.15, 1.5, 2, 2.5, 3] as const;
export type LineSpacingPreset = (typeof LINE_SPACING_PRESETS)[number];
export type SpecialIndentKind = "none" | "first" | "hanging";

interface FormatSpec {
  min: number;
  max: number;
  step: number;
  omitZero: boolean;
}

export const PARAGRAPH_FORMAT_SPECS: Readonly<
  Record<ParagraphFormatAttr, FormatSpec>
> = {
  indentStart: { min: 0, max: 6, step: 0.25, omitZero: true },
  indentEnd: { min: 0, max: 6, step: 0.25, omitZero: true },
  textIndent: { min: -4, max: 4, step: 0.25, omitZero: true },
  spaceBefore: { min: 0, max: 4, step: 0.25, omitZero: false },
  spaceAfter: { min: 0, max: 4, step: 0.25, omitZero: false },
  lineHeight: { min: 1, max: 3, step: 0.05, omitZero: false },
  lineHeightAtLeast: { min: 0.25, max: 4, step: 0.25, omitZero: false },
  lineHeightExact: { min: 0.25, max: 4, step: 0.25, omitZero: false },
};

const CLASS_PREFIXES: Record<ParagraphFormatAttr, string> = {
  indentStart: "sd-indent-start-",
  indentEnd: "sd-indent-end-",
  textIndent: "sd-text-indent-",
  spaceBefore: "sd-space-before-",
  spaceAfter: "sd-space-after-",
  lineHeight: "sd-line-height-",
  lineHeightAtLeast: "sd-line-height-at-least-",
  lineHeightExact: "sd-line-height-exact-",
};

function onGrid(value: number, step: number): boolean {
  const units = value / step;
  return Math.abs(units - Math.round(units)) < 1e-9;
}

export function isValidParagraphFormatValue(
  attr: ParagraphFormatAttr,
  value: unknown,
): value is number {
  if (typeof value !== "number" || !Number.isFinite(value)) return false;
  const spec = PARAGRAPH_FORMAT_SPECS[attr];
  if (value < spec.min || value > spec.max || !onGrid(value, spec.step)) {
    return false;
  }
  if (attr === "textIndent" && value !== 0 && Math.abs(value) < 0.25) {
    return false;
  }
  return true;
}

function normalizedGridValue(attr: ParagraphFormatAttr, value: number): number {
  const step = PARAGRAPH_FORMAT_SPECS[attr].step;
  const units = Math.round(value / step);
  return attr === "lineHeight" ? units / 20 : units / 4;
}

function encodedNumber(value: number): string {
  return String(value).replace(".", "p");
}

/** Published/editor class for one canonical attribute value (null if unset). */
export function paragraphFormatClass(
  attr: ParagraphFormatAttr,
  value: unknown,
): string | null {
  if (!isValidParagraphFormatValue(attr, value)) return null;
  const spec = PARAGRAPH_FORMAT_SPECS[attr];
  if (value === 0 && spec.omitZero) return null;
  const gridValue = normalizedGridValue(attr, value);
  if (attr === "textIndent" && gridValue < 0) {
    return `sd-text-indent-h${encodedNumber(-gridValue)}`;
  }
  return `${CLASS_PREFIXES[attr]}${encodedNumber(gridValue)}`;
}

interface FormatClassEntry {
  attr: ParagraphFormatAttr;
  value: number;
}

function buildFormatClassTable(): ReadonlyMap<string, FormatClassEntry> {
  const table = new Map<string, FormatClassEntry>();
  const add = (attr: ParagraphFormatAttr, value: number) => {
    const className = paragraphFormatClass(attr, value);
    if (!className)
      throw new Error(`Invalid formatting value ${attr}=${value}`);
    table.set(className, { attr, value });
  };
  for (let i = 1; i <= 24; i += 1) {
    add("indentStart", i / 4);
    add("indentEnd", i / 4);
  }
  for (let i = 1; i <= 16; i += 1) {
    add("textIndent", i / 4);
    add("textIndent", -i / 4);
  }
  for (let i = 0; i <= 16; i += 1) {
    add("spaceBefore", i / 4);
    add("spaceAfter", i / 4);
  }
  for (let i = 0; i <= 40; i += 1) {
    add("lineHeight", Math.round((1 + i * 0.05) * 100) / 100);
  }
  for (let i = 1; i <= 16; i += 1) {
    add("lineHeightAtLeast", i / 4);
    add("lineHeightExact", i / 4);
  }
  return table;
}

/** All 187 bounded static class tokens shared with the backend converters. */
export const PARAGRAPH_FORMAT_CLASS_TABLE = buildFormatClassTable();

/** Read this attribute's class value from an element's class list. */
export function paragraphFormatAttrFromElement(
  element: Element,
  attr: ParagraphFormatAttr,
): number | null {
  for (const className of Array.from(element.classList)) {
    const entry = PARAGRAPH_FORMAT_CLASS_TABLE.get(className);
    if (entry?.attr === attr) return entry.value;
  }
  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function canonicalizeNode(node: unknown): unknown {
  if (!isRecord(node)) return node;
  const copy: Record<string, unknown> = { ...node };
  if (Array.isArray(node.content)) {
    copy.content = node.content.map(canonicalizeNode);
  }
  if (node.type === "paragraph" || node.type === "heading") {
    if (isRecord(node.attrs)) {
      const attrs = { ...node.attrs };
      for (const attr of PARAGRAPH_FORMAT_ATTRS) {
        if (!(attr in attrs)) continue;
        const value = attrs[attr];
        if (value === null || value === undefined) {
          delete attrs[attr];
          continue;
        }
        if (
          PARAGRAPH_FORMAT_SPECS[attr].omitZero &&
          typeof value === "number" &&
          value === 0
        ) {
          delete attrs[attr];
        }
      }
      if (Object.keys(attrs).length === 0) {
        delete copy.attrs;
      } else {
        copy.attrs = attrs;
      }
    }
  }
  return copy;
}

/**
 * Canonical TipTap JSON for saves and `onChange` (decisions 0050/0051):
 * omit null/absent attributes and zero indentation/text-indent on paragraphs
 * and headings, retain explicit zero spacing and line-height 1, and preserve
 * every invalid/off-grid/conflicting/wrong-node value so the server rejects
 * it loudly.
 */
export function canonicalizeParagraphFormat(json: unknown): unknown {
  return canonicalizeNode(json);
}

/** Clamp one quick indent step on the 0.25rem grid within 0–6rem. */
export function adjustIndentStart(current: unknown, delta: number): number {
  const base = isValidParagraphFormatValue("indentStart", current)
    ? current
    : 0;
  const next = Math.min(
    PARAGRAPH_FORMAT_SPECS.indentStart.max,
    Math.max(
      PARAGRAPH_FORMAT_SPECS.indentStart.min,
      Math.round((base + delta) / 0.25) * 0.25,
    ),
  );
  return next === 0 ? 0 : next;
}

export function formatValueText(value: number): string {
  return Object.is(value, -0) ? "0" : String(value);
}

/** True only for an explicit positive numeric spacing override. */
export function hasExplicitPositiveSpacing(value: unknown): boolean {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

/** Classify a selected block's special indent for quick-menu state. */
export function specialIndentKindOf(value: unknown): SpecialIndentKind {
  if (typeof value === "number" && Number.isFinite(value) && value !== 0) {
    return value > 0 ? "first" : "hanging";
  }
  return "none";
}

/**
 * Quick-menu special indent value: preserve a valid existing magnitude,
 * default absent/invalid magnitudes to 0.5rem, and flip sign for First
 * Line/Hanging; None clears the attribute.
 */
export function specialIndentValue(
  current: unknown,
  kind: SpecialIndentKind,
): number | null {
  if (kind === "none") return null;
  const magnitude =
    isValidParagraphFormatValue("textIndent", current) && current !== 0
      ? Math.abs(current)
      : DEFAULT_SPECIAL_INDENT_REM;
  return kind === "first" ? magnitude : -magnitude;
}

export const RECENT_LIST_STYLES_KEY = "scriptorium-editor-recent-list-styles";
export const MAX_RECENT_LIST_STYLES = 5;

export type ListFamily = "bullet" | "ordered";

export const BULLET_LIST_STYLES = [
  { token: "bullet-disc", glyph: "•", label: "Disc" },
  { token: "bullet-circle", glyph: "○", label: "Circle" },
  { token: "bullet-square", glyph: "■", label: "Square" },
  { token: "bullet-square-hollow", glyph: "□", label: "Hollow square" },
  { token: "bullet-star", glyph: "★", label: "Star" },
  { token: "bullet-arrow", glyph: "→", label: "Arrow" },
  { token: "bullet-plus", glyph: "+", label: "Plus" },
  { token: "bullet-dash", glyph: "–", label: "Dash" },
  { token: "bullet-diamond", glyph: "◆", label: "Diamond" },
  { token: "bullet-diamond-hollow", glyph: "◇", label: "Hollow diamond" },
  { token: "bullet-four-diamonds", glyph: "❖", label: "Four diamonds" },
  { token: "bullet-arrowhead", glyph: "➢", label: "Arrowhead" },
  { token: "bullet-check", glyph: "✓", label: "Check" },
  { token: "bullet-cross", glyph: "✗", label: "Cross" },
  { token: "bullet-square-shadow", glyph: "❑", label: "Shadow square" },
] as const;

export type BulletListStyle = (typeof BULLET_LIST_STYLES)[number]["token"];

export const ORDERED_LIST_FAMILIES = [
  { id: "upper-roman", label: "Upper Roman", sample: "I" },
  { id: "upper-alpha", label: "Upper Alpha", sample: "A" },
  { id: "decimal", label: "Decimal", sample: "1" },
  { id: "lower-alpha", label: "Lower Alpha", sample: "a" },
  { id: "lower-roman", label: "Lower Roman", sample: "i" },
] as const;

export type OrderedListFamily = (typeof ORDERED_LIST_FAMILIES)[number]["id"];

export const ORDERED_LIST_DELIMITERS = [
  { id: "period", label: "period", suffix: ".", prefix: "" },
  { id: "paren", label: "parenthesis", suffix: ")", prefix: "" },
  { id: "parens", label: "parentheses", suffix: ")", prefix: "(" },
] as const;

export type OrderedListDelimiter =
  (typeof ORDERED_LIST_DELIMITERS)[number]["id"];

export type OrderedListStyle =
  `ordered-${OrderedListFamily}-${OrderedListDelimiter}`;

export interface OrderedListStyleOption {
  token: OrderedListStyle;
  family: OrderedListFamily;
  delimiter: OrderedListDelimiter;
  label: string;
  preview: string;
}

export const ORDERED_LIST_STYLES: readonly OrderedListStyleOption[] =
  ORDERED_LIST_FAMILIES.flatMap((family) =>
    ORDERED_LIST_DELIMITERS.map((delimiter) => ({
      token: `ordered-${family.id}-${delimiter.id}` as OrderedListStyle,
      family: family.id,
      delimiter: delimiter.id,
      label: `${family.label} ${delimiter.label}`,
      preview: `${delimiter.prefix}${family.sample}${delimiter.suffix}`,
    })),
  );

export type ListStyle = BulletListStyle | OrderedListStyle;

export const DEFAULT_BULLET_LIST_STYLE: BulletListStyle = "bullet-disc";
export const DEFAULT_ORDERED_LIST_STYLE: OrderedListStyle =
  "ordered-decimal-period";

const bulletStyleByToken = new Map<string, (typeof BULLET_LIST_STYLES)[number]>(
  BULLET_LIST_STYLES.map((style) => [style.token, style]),
);
const orderedStyleByToken = new Map<string, OrderedListStyleOption>(
  ORDERED_LIST_STYLES.map((style) => [style.token, style]),
);

export function isBulletListStyle(value: unknown): value is BulletListStyle {
  return typeof value === "string" && bulletStyleByToken.has(value);
}

export function isOrderedListStyle(value: unknown): value is OrderedListStyle {
  return typeof value === "string" && orderedStyleByToken.has(value);
}

export function isListStyle(value: unknown): value is ListStyle {
  return isBulletListStyle(value) || isOrderedListStyle(value);
}

export function listStyleFamily(style: ListStyle): ListFamily {
  return style.startsWith("bullet-") ? "bullet" : "ordered";
}

export function defaultListStyleForFamily(family: ListFamily): ListStyle {
  return family === "bullet"
    ? DEFAULT_BULLET_LIST_STYLE
    : DEFAULT_ORDERED_LIST_STYLE;
}

export function listStyleClass(value: unknown): string | null {
  return isListStyle(value) ? `sd-list-${value}` : null;
}

export function listStyleFromElement(
  element: Element,
  family: ListFamily,
): ListStyle | null {
  for (const className of Array.from(element.classList)) {
    if (!className.startsWith("sd-list-")) continue;
    const token = className.slice("sd-list-".length);
    if (family === "bullet" && isBulletListStyle(token)) return token;
    if (family === "ordered" && isOrderedListStyle(token)) return token;
  }
  return null;
}

export function listStyleLabel(style: ListStyle): string {
  if (isBulletListStyle(style)) {
    return bulletStyleByToken.get(style)?.label ?? style;
  }
  return orderedStyleByToken.get(style)?.label ?? style;
}

export function listStylePreview(style: ListStyle): string {
  if (isBulletListStyle(style)) {
    return bulletStyleByToken.get(style)?.glyph ?? "";
  }
  return orderedStyleByToken.get(style)?.preview ?? "";
}

export interface RecentListStyles {
  bullet: BulletListStyle[];
  ordered: OrderedListStyle[];
}

export function emptyRecentListStyles(): RecentListStyles {
  return { bullet: [], ordered: [] };
}

function defaultStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function sanitizeRecentFamily(
  value: unknown,
  family: "bullet",
): BulletListStyle[];
function sanitizeRecentFamily(
  value: unknown,
  family: "ordered",
): OrderedListStyle[];
function sanitizeRecentFamily(value: unknown, family: ListFamily): ListStyle[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: ListStyle[] = [];
  for (const item of value) {
    const valid =
      family === "bullet" ? isBulletListStyle(item) : isOrderedListStyle(item);
    if (!valid || seen.has(item as string)) continue;
    seen.add(item as string);
    result.push(item as ListStyle);
    if (result.length === MAX_RECENT_LIST_STYLES) break;
  }
  return result;
}

/** Read browser-local Recent styles, ignoring corrupted or invalid values. */
export function readRecentListStyles(
  storage: Storage | null = defaultStorage(),
): RecentListStyles {
  if (!storage) return emptyRecentListStyles();
  let parsed: unknown;
  try {
    const raw = storage.getItem(RECENT_LIST_STYLES_KEY);
    if (!raw) return emptyRecentListStyles();
    parsed = JSON.parse(raw);
  } catch {
    return emptyRecentListStyles();
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return emptyRecentListStyles();
  }
  const record = parsed as Record<string, unknown>;
  return {
    bullet: sanitizeRecentFamily(record.bullet, "bullet"),
    ordered: sanitizeRecentFamily(record.ordered, "ordered"),
  };
}

/** Record one applied style newest-first per family (max 5, deduped). */
export function recordRecentListStyle(
  style: ListStyle,
  storage: Storage | null = defaultStorage(),
): RecentListStyles {
  const current = readRecentListStyles(storage);
  if (!isListStyle(style)) return current;
  if (isBulletListStyle(style)) {
    const bullet = [
      style,
      ...current.bullet.filter((item) => item !== style),
    ].slice(0, MAX_RECENT_LIST_STYLES);
    const next = { ...current, bullet };
    writeRecentListStyles(next, storage);
    return next;
  }
  const ordered = [
    style,
    ...current.ordered.filter((item) => item !== style),
  ].slice(0, MAX_RECENT_LIST_STYLES);
  const next = { ...current, ordered };
  writeRecentListStyles(next, storage);
  return next;
}

function writeRecentListStyles(
  value: RecentListStyles,
  storage: Storage | null,
): void {
  if (!storage) return;
  try {
    storage.setItem(RECENT_LIST_STYLES_KEY, JSON.stringify(value));
  } catch {
    // Storage can be unavailable or full; Recent is an optional convenience.
  }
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
  if (node.type === "bulletList" || node.type === "orderedList") {
    if (isRecord(node.attrs)) {
      const attrs = { ...node.attrs };
      if (attrs.listStyle === null || attrs.listStyle === undefined) {
        delete attrs.listStyle;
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
 * Canonical TipTap JSON for saves and `onChange`: list style null/absent is
 * omitted; invalid or wrong-family values are preserved so the server
 * rejects them loudly (decision 0054).
 */
export function canonicalizeListStyles(json: unknown): unknown {
  return canonicalizeNode(json);
}

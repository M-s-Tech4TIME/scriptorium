export const CODE_LANGUAGES = [
  { id: "python", label: "Python" },
  { id: "javascript", label: "JavaScript" },
  { id: "typescript", label: "TypeScript" },
  { id: "html", label: "HTML" },
  { id: "css", label: "CSS" },
  { id: "scss", label: "SCSS" },
  { id: "json", label: "JSON" },
  { id: "yaml", label: "YAML" },
  { id: "toml", label: "TOML" },
  { id: "xml", label: "XML" },
  { id: "bash", label: "Bash" },
  { id: "shell", label: "Shell" },
  { id: "console", label: "Console" },
  { id: "powershell", label: "PowerShell" },
  { id: "sql", label: "SQL" },
  { id: "postgresql", label: "PostgreSQL" },
  { id: "mysql", label: "MySQL" },
  { id: "c", label: "C" },
  { id: "cpp", label: "C++" },
  { id: "csharp", label: "C#" },
  { id: "java", label: "Java" },
  { id: "kotlin", label: "Kotlin" },
  { id: "go", label: "Go" },
  { id: "rust", label: "Rust" },
  { id: "ruby", label: "Ruby" },
  { id: "php", label: "PHP" },
  { id: "swift", label: "Swift" },
  { id: "scala", label: "Scala" },
  { id: "r", label: "R" },
  { id: "perl", label: "Perl" },
  { id: "lua", label: "Lua" },
  { id: "rst", label: "reStructuredText" },
  { id: "markdown", label: "Markdown" },
  { id: "latex", label: "LaTeX" },
  { id: "diff", label: "Diff" },
  { id: "dockerfile", label: "Dockerfile" },
  { id: "makefile", label: "Makefile" },
  { id: "ini", label: "INI" },
  { id: "graphql", label: "GraphQL" },
  { id: "protobuf", label: "Protobuf" },
  { id: "nginx", label: "Nginx" },
] as const;

export type CodeLanguageId = (typeof CODE_LANGUAGES)[number]["id"];

export const CODE_LABEL = "Code";

/** Approved source-only shorthands → canonical id (decision 0046). */
export const CODE_LANGUAGE_ALIASES: Readonly<Record<string, CodeLanguageId>> = {
  py: "python",
  js: "javascript",
  ts: "typescript",
  yml: "yaml",
  sh: "shell",
  ps1: "powershell",
  postgres: "postgresql",
  "c++": "cpp",
  cs: "csharp",
  restructuredtext: "rst",
  md: "markdown",
  tex: "latex",
  docker: "dockerfile",
  make: "makefile",
  proto: "protobuf",
};

export interface CodeLanguageOption {
  id: CodeLanguageId | null;
  label: string;
  aliases: readonly string[];
}

const aliasesByLanguage = new Map<CodeLanguageId, string[]>();
for (const [alias, id] of Object.entries(CODE_LANGUAGE_ALIASES)) {
  const list = aliasesByLanguage.get(id) ?? [];
  list.push(alias);
  aliasesByLanguage.set(id, list);
}

export const CODE_LANGUAGE_OPTIONS: readonly CodeLanguageOption[] = [
  ...CODE_LANGUAGES.map(({ id, label }) => ({
    id,
    label,
    aliases: aliasesByLanguage.get(id) ?? [],
  })),
  { id: null, label: CODE_LABEL, aliases: [] },
];

const canonicalIds = new Set<string>(
  CODE_LANGUAGES.map(({ id }) => id as string),
);
const labelsById = new Map<string, string>(
  CODE_LANGUAGES.map(({ id, label }) => [id, label]),
);

export function isCodeLanguage(value: unknown): value is CodeLanguageId {
  return typeof value === "string" && canonicalIds.has(value);
}

/**
 * Normalize a source lexer token (markdown fence info string) to a canonical
 * id or Code (null). Approved shorthands map to canonical ids; unknown tokens
 * are preserved verbatim so canonical validation fails loud instead of
 * silently losing the author's language.
 */
export function normalizeSourceLanguage(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const token = value.trim().toLowerCase();
  if (!token) return null;
  if (token === "text") return null;
  if (isCodeLanguage(token)) return token;
  return CODE_LANGUAGE_ALIASES[token] ?? token;
}

/** Display label for a canonical language id, or Code when absent. */
export function codeLanguageLabel(language: unknown): string {
  if (language === null || language === undefined || language === "") {
    return CODE_LABEL;
  }
  return typeof language === "string"
    ? (labelsById.get(language) ?? language)
    : String(language);
}

/** Filter picker options by label, canonical id, and approved shorthand. */
export function filterCodeLanguageOptions(query: string): CodeLanguageOption[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...CODE_LANGUAGE_OPTIONS];
  return CODE_LANGUAGE_OPTIONS.filter((option) => {
    const terms = [
      option.label.toLowerCase(),
      option.id?.toLowerCase() ?? "",
      ...option.aliases,
    ];
    return terms.some((term) => term.includes(needle));
  });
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
  if (node.type === "codeBlock") {
    const rawAttrs = isRecord(node.attrs) ? { ...node.attrs } : {};
    const language = rawAttrs.language;
    if (language === null || language === undefined || language === "") {
      delete rawAttrs.language;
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
 * Canonical TipTap JSON for saves and `onChange`: a Code/no-language block
 * omits the `language` attribute entirely (matching backend canon_doc).
 */
export function canonicalizeCodeBlocks(json: unknown): unknown {
  return canonicalizeNode(json);
}

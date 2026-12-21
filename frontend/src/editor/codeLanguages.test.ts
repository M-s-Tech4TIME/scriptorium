import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import {
  CODE_LABEL,
  CODE_LANGUAGE_ALIASES,
  CODE_LANGUAGE_OPTIONS,
  CODE_LANGUAGES,
  canonicalizeCodeBlocks,
  codeLanguageLabel,
  filterCodeLanguageOptions,
  isCodeLanguage,
  normalizeSourceLanguage,
} from "./codeLanguages";

const themeJs = readFileSync(
  resolve(
    process.cwd(),
    "../backend/app/sphinx/theme/scriptorium/static/scriptorium.js",
  ),
  "utf8",
);

function themeLanguageLabels(): Record<string, string> {
  const block = /var LANG_NAMES = \{([\s\S]*?)\};/.exec(themeJs)?.[1] ?? "";
  return Object.fromEntries(
    [...block.matchAll(/(\w+): "([^"]+)"/g)].map(([, key, label]) => [
      key ?? "",
      label ?? "",
    ]),
  );
}

describe("code language metadata", () => {
  it("lists the 41 approved canonical languages and their display labels", () => {
    expect(CODE_LANGUAGES.map(({ id }) => id)).toEqual([
      "python",
      "javascript",
      "typescript",
      "html",
      "css",
      "scss",
      "json",
      "yaml",
      "toml",
      "xml",
      "bash",
      "shell",
      "console",
      "powershell",
      "sql",
      "postgresql",
      "mysql",
      "c",
      "cpp",
      "csharp",
      "java",
      "kotlin",
      "go",
      "rust",
      "ruby",
      "php",
      "swift",
      "scala",
      "r",
      "perl",
      "lua",
      "rst",
      "markdown",
      "latex",
      "diff",
      "dockerfile",
      "makefile",
      "ini",
      "graphql",
      "protobuf",
      "nginx",
    ]);
    expect(CODE_LANGUAGES.map(({ label }) => label)).toEqual([
      "Python",
      "JavaScript",
      "TypeScript",
      "HTML",
      "CSS",
      "SCSS",
      "JSON",
      "YAML",
      "TOML",
      "XML",
      "Bash",
      "Shell",
      "Console",
      "PowerShell",
      "SQL",
      "PostgreSQL",
      "MySQL",
      "C",
      "C++",
      "C#",
      "Java",
      "Kotlin",
      "Go",
      "Rust",
      "Ruby",
      "PHP",
      "Swift",
      "Scala",
      "R",
      "Perl",
      "Lua",
      "reStructuredText",
      "Markdown",
      "LaTeX",
      "Diff",
      "Dockerfile",
      "Makefile",
      "INI",
      "GraphQL",
      "Protobuf",
      "Nginx",
    ]);
    expect(CODE_LANGUAGE_OPTIONS.map(({ label }) => label).at(-1)).toBe(
      CODE_LABEL,
    );
    expect(CODE_LANGUAGE_OPTIONS).toHaveLength(42);
  });

  it("keeps the approved source shorthands and labels in parity with the theme", () => {
    expect(CODE_LANGUAGE_ALIASES).toEqual({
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
    });
    const labels = themeLanguageLabels();
    for (const { id, label } of CODE_LANGUAGES) {
      expect(labels[id], `theme label for ${id}`).toBe(label);
    }
    // Preserved 0034 label not in the approved editor allowlist.
    expect(labels.myst).toBe("MyST");
  });

  it("filters by friendly label, canonical id, and shorthand", () => {
    const labels = (query: string) =>
      filterCodeLanguageOptions(query).map(({ label }) => label);

    expect(filterCodeLanguageOptions("")).toHaveLength(42);
    expect(labels("py")).toContain("Python");
    expect(labels("js")).toEqual(
      expect.arrayContaining(["JavaScript", "JSON"]),
    );
    expect(labels("yml")).toEqual(["YAML"]);
    expect(labels("c++")).toEqual(["C++"]);
    expect(labels("cs")).toContain("C#");
    expect(labels("restructured")).toEqual(["reStructuredText"]);
    expect(labels("TEX")).toEqual(
      expect.arrayContaining(["reStructuredText", "LaTeX"]),
    );
    expect(labels("not-a-language")).toEqual([]);
    expect(labels("code")).toEqual(["Code"]);
  });

  it("normalizes source aliases, text to Code, and preserves unknown tokens", () => {
    expect(normalizeSourceLanguage("py")).toBe("python");
    expect(normalizeSourceLanguage("PY")).toBe("python");
    expect(normalizeSourceLanguage("c++")).toBe("cpp");
    expect(normalizeSourceLanguage("restructuredtext")).toBe("rst");
    expect(normalizeSourceLanguage("python")).toBe("python");
    expect(normalizeSourceLanguage("text")).toBeNull();
    expect(normalizeSourceLanguage("TEXT")).toBeNull();
    expect(normalizeSourceLanguage("")).toBeNull();
    expect(normalizeSourceLanguage(null)).toBeNull();
    // Unknown tokens stay verbatim so backend validation fails loud.
    expect(normalizeSourceLanguage("foobar")).toBe("foobar");
  });

  it("labels canonical ids, Code fallback, and legacy raw values", () => {
    expect(codeLanguageLabel("python")).toBe("Python");
    expect(codeLanguageLabel("cpp")).toBe("C++");
    expect(codeLanguageLabel(null)).toBe("Code");
    expect(codeLanguageLabel(undefined)).toBe("Code");
    expect(codeLanguageLabel("")).toBe("Code");
    expect(codeLanguageLabel("py")).toBe("py");
    expect(isCodeLanguage("python")).toBe(true);
    expect(isCodeLanguage("py")).toBe(false);
    expect(isCodeLanguage(null)).toBe(false);
  });
});

describe("canonicalizeCodeBlocks", () => {
  it("omits language attrs for Code and preserves canonical languages", () => {
    const input = {
      type: "doc",
      content: [
        {
          type: "codeBlock",
          attrs: { language: null },
          content: [{ type: "text", text: "a" }],
        },
        {
          type: "codeBlock",
          attrs: { language: "" },
          content: [{ type: "text", text: "b" }],
        },
        {
          type: "codeBlock",
          attrs: { language: "python" },
          content: [{ type: "text", text: "c" }],
        },
        {
          type: "admonition",
          attrs: { kind: "note" },
          content: [
            {
              type: "admonition",
              attrs: { kind: "note", title: null },
              content: [
                {
                  type: "codeBlock",
                  content: [{ type: "text", text: "d" }],
                },
              ],
            },
          ],
        },
      ],
    };
    expect(canonicalizeCodeBlocks(input)).toEqual({
      type: "doc",
      content: [
        { type: "codeBlock", content: [{ type: "text", text: "a" }] },
        { type: "codeBlock", content: [{ type: "text", text: "b" }] },
        {
          type: "codeBlock",
          attrs: { language: "python" },
          content: [{ type: "text", text: "c" }],
        },
        {
          type: "admonition",
          attrs: { kind: "note" },
          content: [
            {
              type: "admonition",
              attrs: { kind: "note", title: null },
              content: [
                {
                  type: "codeBlock",
                  content: [{ type: "text", text: "d" }],
                },
              ],
            },
          ],
        },
      ],
    });
  });

  it("does not silently rewrite unknown or legacy language values", () => {
    const result = canonicalizeCodeBlocks({
      type: "codeBlock",
      attrs: { language: "py" },
      content: [],
    });
    expect(result).toEqual({
      type: "codeBlock",
      attrs: { language: "py" },
      content: [],
    });
    expect(canonicalizeCodeBlocks("value")).toBe("value");
    expect(canonicalizeCodeBlocks(null)).toBeNull();
  });
});

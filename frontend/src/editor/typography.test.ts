import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { BULLET_LIST_STYLES, ORDERED_LIST_STYLES } from "./listStyles";
import { PARAGRAPH_FORMAT_CLASS_TABLE } from "./paragraphFormat";

const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");
const themeCss = readFileSync(
  resolve(
    process.cwd(),
    "../backend/app/sphinx/theme/scriptorium/static/scriptorium.css",
  ),
  "utf8",
);
const fontPath = (name: string) => resolve(process.cwd(), "public/fonts", name);
const themeFontPath = (name: string) =>
  resolve(
    process.cwd(),
    "../backend/app/sphinx/theme/scriptorium/static/fonts",
    name,
  );

type Rule = { selector: string; body: string };

function parseRules(source: string): Rule[] {
  const stripped = source.replace(/\/\*[\s\S]*?\*\//g, "");
  return [...stripped.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(
    ([, rawSelector = "", body = ""]) => ({
      selector: rawSelector.replace(/\s+/g, " ").trim(),
      body,
    }),
  );
}

const rules = parseRules(css);
const themeRules = parseRules(themeCss);

function blocksIn(source: Rule[], selector: string, name: string): string[] {
  const matches = source
    .filter((rule) => rule.selector === selector)
    .map((rule) => rule.body);
  if (!matches.length) throw new Error(`missing ${name} CSS block ${selector}`);
  return matches;
}

function block(selector: string): string {
  return blocksIn(rules, selector, "editor")[0] ?? "";
}

function declarations(body: string): Map<string, string> {
  const found = new Map<string, string>();
  for (const match of body.matchAll(/([a-zA-Z-][\w-]*)\s*:\s*([^;]+);/g)) {
    const name = match[1] ?? "";
    const value = (match[2] ?? "").replace(/\s+/g, " ").trim();
    if (name) found.set(name, value);
  }
  return found;
}

function combinedDeclarations(
  source: Rule[],
  selector: string,
  name: string,
): Map<string, string> {
  const found = new Map<string, string>();
  for (const body of blocksIn(source, selector, name)) {
    for (const [prop, value] of declarations(body)) found.set(prop, value);
  }
  return found;
}

function declaration(
  source: Rule[],
  selector: string,
  property: string,
  name: string,
): string {
  const value = combinedDeclarations(source, selector, name).get(property);
  if (value === undefined) {
    throw new Error(
      `missing ${name} CSS declaration ${selector} { ${property} }`,
    );
  }
  return value;
}

const editorVariables = new Map<string, string>();
for (const body of blocksIn(rules, ":root", "editor")) {
  for (const [prop, value] of declarations(body)) {
    if (prop.startsWith("--")) editorVariables.set(prop, value);
  }
}

const themeVariables = new Map<string, string>();
for (const body of blocksIn(themeRules, ":root", "theme")) {
  for (const [prop, value] of declarations(body)) {
    if (prop.startsWith("--")) themeVariables.set(prop, value);
  }
}

function resolveThemeTokens(value: string): string {
  let current = value;
  for (let depth = 0; depth < 10; depth += 1) {
    const next = current.replace(/var\((--[\w-]+)\)/g, (match, name) => {
      return themeVariables.get(name) ?? match;
    });
    if (next === current) break;
    current = next;
  }
  return current.replace(/\s+/g, " ").trim();
}

function normalizedColor(value: string): string {
  const resolved = resolveThemeTokens(value).toLowerCase();
  const hex = resolved.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (!hex) return resolved;
  const digits = hex[1] ?? "";
  if (digits.length === 3) {
    return "#" + [...digits].map((digit) => digit + digit).join("");
  }
  return `#${digits}`;
}

function normalizedCssValue(value: string): string {
  return resolveThemeTokens(value)
    .replace(/,\s+/g, ", ")
    .replace(/\s+/g, " ")
    .trim();
}

function compact(body: string): string {
  return body.replace(/\s+/g, " ").trim();
}

describe("editor typography parity with the published theme", () => {
  it("vendors the same Inter faces and OFL text as the published theme", () => {
    expect(css).toContain(
      'src: url("/fonts/inter-latin.woff2") format("woff2");',
    );
    expect(css).toContain(
      'src: url("/fonts/inter-latin-italic.woff2") format("woff2");',
    );
    expect(css).toContain("font-weight: 100 900;");
    expect(css).toContain("font-display: swap;");

    for (const name of [
      "inter-latin.woff2",
      "inter-latin-italic.woff2",
      "OFL-Inter.txt",
    ]) {
      expect(existsSync(fontPath(name))).toBe(true);
      expect(existsSync(themeFontPath(name))).toBe(true);
      expect(
        readFileSync(fontPath(name)).equals(readFileSync(themeFontPath(name))),
      ).toBe(true);
    }
    expect(readFileSync(fontPath("OFL-Inter.txt"), "utf8")).toMatch(
      /SIL OPEN FONT LICENSE/i,
    );
  });

  it("uses the published Inter and monospace stacks and 17px/1.65 body", () => {
    const root = compact(block(":root"));
    expect(root).toContain(
      '--font-sans: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif;',
    );
    expect(root).toContain(
      '--font-mono: ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;',
    );

    const tiptap = compact(block(".tiptap"));
    expect(tiptap).toContain("color: #14201a;");
    expect(tiptap).toContain("font-family: var(--font-sans);");
    expect(tiptap).toContain("font-size: 17px;");
    expect(tiptap).toContain("line-height: 1.65;");
  });

  it("matches the published weight-800 heading scale for H1–H6", () => {
    const headings = compact(
      block(
        ".tiptap h1, .tiptap h2, .tiptap h3, .tiptap h4, .tiptap h5, .tiptap h6",
      ),
    );
    expect(headings).toContain("margin: 48px 0 12px;");
    expect(headings).toContain("color: #14201a;");
    expect(headings).toContain("font-family: var(--font-sans);");
    expect(headings).toContain("font-weight: 800;");
    expect(headings).toContain("line-height: 1.25;");

    expect(compact(block(".tiptap h1"))).toContain("margin-top: 0;");
    for (const [level, size] of [
      [1, "2.1rem"],
      [2, "1.64rem"],
      [3, "1.28rem"],
      [4, "1rem"],
    ] as const) {
      expect(block(`.tiptap h${level}`)).toContain(`font-size: ${size};`);
    }
    expect(block(".tiptap h5, .tiptap h6")).toContain("font-size: 0.875rem;");
  });

  it("mirrors published paragraph, list, quote, code, link, and rule styles", () => {
    expect(block(".tiptap p")).toContain("margin: 0 0 16px;");
    expect(compact(block(".tiptap ul, .tiptap ol"))).toContain(
      "margin: 0 0 16px;",
    );
    expect(compact(block(".tiptap ul, .tiptap ol"))).toContain(
      "padding-left: 0;",
    );
    expect(compact(block(".tiptap li > :is(ul, ol)"))).toContain(
      "padding-left: 32px;",
    );
    expect(block(".tiptap li")).toContain("margin-bottom: 0;");
    expect(block(".tiptap li > p")).toContain("margin-bottom: 4px;");

    const quote = compact(block(".tiptap blockquote"));
    expect(quote).toContain("margin: 24px 0;");
    expect(quote).toContain("padding: 12px 24px;");
    expect(quote).toContain("border-left: 3px solid #2e8b6a;");
    expect(quote).toContain("border-radius: 0 2px 2px 0;");
    expect(quote).toContain("background: #16251e;");
    expect(quote).toContain("color: #e8efe4;");

    const code = compact(block(".tiptap code"));
    expect(code).toContain("padding: 2px 5px;");
    expect(code).toContain("border-radius: 2px;");
    expect(code).toContain("background: #d8e7dd;");
    expect(code).toContain("color: #2e5c43;");
    expect(code).toContain("font-family: var(--font-mono);");
    expect(code).toContain("font-size: 0.85em;");

    const pre = compact(block(".tiptap pre"));
    expect(pre).toContain("max-height: 30rem;");
    expect(pre).toContain("margin: 24px 0;");
    expect(pre).toContain("padding: 16px;");
    expect(pre).toContain("border: 1px solid #24382f;");
    expect(pre).toContain("border-radius: 2px;");
    expect(pre).toContain("background: #0f1a15;");
    expect(pre).toContain("color: #e8efe4;");
    expect(pre).toContain("font-size: 0.875em;");
    expect(pre).toContain("line-height: 1.55;");

    expect(compact(block(".tiptap a"))).toContain("color: #1f6b53;");
    expect(compact(block(".tiptap a"))).toContain(
      "text-underline-offset: 2px;",
    );
    expect(compact(block(".tiptap hr"))).toContain(
      "border-top: 1px solid #cfd8cf;",
    );
  });
  it("mirrors the published 11-callout palette, icons, and structure", () => {
    const kinds = [
      "",
      "note",
      "seealso",
      "tip",
      "hint",
      "important",
      "attention",
      "caution",
      "warning",
      "danger",
      "error",
    ] as const;
    for (const kind of kinds) {
      const themeSelector = kind ? `.admonition.${kind}` : ".admonition";
      const editorSelector = kind
        ? `.tiptap .admonition.${kind}`
        : ".tiptap .admonition";
      for (const property of ["--sd-adm-rule", "--sd-adm-bg", "--sd-adm-ink"]) {
        const themeValue = normalizedColor(
          declaration(themeRules, themeSelector, property, "theme"),
        );
        const editorValue = normalizedColor(
          declaration(rules, editorSelector, property, "editor"),
        );
        expect(editorValue, `${kind || "generic"} ${property}`).toBe(
          themeValue,
        );
      }
      expect(
        declaration(rules, editorSelector, "--sd-adm-icon", "editor").trim(),
        `${kind || "generic"} icon mask`,
      ).toBe(
        declaration(themeRules, themeSelector, "--sd-adm-icon", "theme").trim(),
      );
    }

    const base = combinedDeclarations(rules, ".tiptap .admonition", "editor");
    const themeBase = combinedDeclarations(themeRules, ".admonition", "theme");
    expect(base.get("margin")).toBe(
      normalizedCssValue(themeBase.get("margin") ?? ""),
    );
    expect(base.get("padding")).toBe(
      normalizedCssValue(themeBase.get("padding") ?? ""),
    );
    expect(base.get("border-left")).toBe(themeBase.get("border-left"));
    expect(base.get("border-radius")).toBe(
      normalizedCssValue(themeBase.get("border-radius") ?? ""),
    );
    expect(base.get("background")).toBe(themeBase.get("background"));
    expect(normalizedColor(base.get("color") ?? "")).toBe(
      normalizedColor(themeBase.get("color") ?? ""),
    );

    const paragraph = combinedDeclarations(
      rules,
      ".tiptap .admonition p",
      "editor",
    );
    const themeParagraph = combinedDeclarations(
      themeRules,
      ".admonition p",
      "theme",
    );
    expect(paragraph.get("margin")).toBe(
      normalizedCssValue(themeParagraph.get("margin") ?? ""),
    );
    expect(
      declaration(
        rules,
        ".tiptap .admonition > :last-child",
        "margin-bottom",
        "editor",
      ),
    ).toBe(
      declaration(
        themeRules,
        ".admonition > :last-child",
        "margin-bottom",
        "theme",
      ),
    );
    expect(
      declaration(
        rules,
        ".tiptap .admonition-body > :last-child",
        "margin-bottom",
        "editor",
      ),
    ).toBe("0");

    const title = combinedDeclarations(
      rules,
      ".tiptap .admonition-title",
      "editor",
    );
    const themeTitle = combinedDeclarations(
      themeRules,
      ".admonition-title",
      "theme",
    );
    expect(title.get("display")).toBe(themeTitle.get("display"));
    expect(title.get("align-items")).toBe(themeTitle.get("align-items"));
    expect(title.get("gap")).toBe(
      normalizedCssValue(themeTitle.get("gap") ?? ""),
    );
    expect(title.get("margin")).toBe(
      normalizedCssValue(themeTitle.get("margin") ?? ""),
    );
    expect(normalizedCssValue(title.get("font-family") ?? "")).toBe(
      normalizedCssValue(themeTitle.get("font-family") ?? ""),
    );
    expect(title.get("font-weight")).toBe(themeTitle.get("font-weight"));
    expect(title.get("font-size")).toBe(themeTitle.get("font-size"));
    expect(title.get("color")).toBe(themeTitle.get("color"));

    const marker = combinedDeclarations(
      rules,
      ".tiptap .admonition-title::before",
      "editor",
    );
    const themeMarker = combinedDeclarations(
      themeRules,
      ".admonition-title::before",
      "theme",
    );
    for (const property of [
      "content",
      "width",
      "height",
      "flex",
      "background",
      "-webkit-mask",
      "mask",
    ]) {
      expect(marker.get(property), `title marker ${property}`).toBe(
        themeMarker.get(property),
      );
    }

    const link = combinedDeclarations(rules, ".tiptap .admonition a", "editor");
    expect(normalizedColor(link.get("color") ?? "")).toBe(
      normalizedColor(
        declaration(themeRules, ".admonition a", "color", "theme"),
      ),
    );
    const hover = combinedDeclarations(
      rules,
      ".tiptap .admonition a:hover",
      "editor",
    );
    expect(normalizedColor(hover.get("color") ?? "")).toBe(
      normalizedColor(
        declaration(themeRules, ".admonition a:hover", "color", "theme"),
      ),
    );
  });

  it("mirrors the published code-block chrome and copy button", () => {
    const parity = (
      editorSelector: string,
      themeSelector: string,
      properties: readonly string[],
    ) => {
      for (const property of properties) {
        const editorValue = normalizedCssValue(
          declaration(rules, editorSelector, property, "editor"),
        ).toLowerCase();
        const themeValue = normalizedCssValue(
          declaration(themeRules, themeSelector, property, "theme"),
        ).toLowerCase();
        expect(editorValue, `${editorSelector} { ${property} }`).toBe(
          themeValue,
        );
      }
    };

    parity(".tiptap .sd-icon", ".sd-icon", ["width", "height", "flex"]);
    // Published blocks carry .highlight (border/background/margin) and
    // .sd-cb (flex chrome) on the same wrapper; the editor node view has no
    // Pygments wrapper, so .sd-cb mirrors both.
    parity(".tiptap .sd-cb", ".sd-cb", [
      "display",
      "flex-direction",
      "overflow",
    ]);
    parity(".tiptap .sd-cb", ".sd-article .highlight", [
      "position",
      "margin",
      "border",
      "border-radius",
      "background",
    ]);
    parity(".tiptap .sd-cb pre", ".sd-article .highlight pre", [
      "margin",
      "padding",
      "overflow",
      "max-height",
      "color",
      "font-size",
      "line-height",
    ]);
    const editorPre = combinedDeclarations(
      rules,
      ".tiptap .sd-cb pre",
      "editor",
    );
    expect(editorPre.get("border")).toBe("0");
    expect(editorPre.get("border-radius")).toBe("0");
    expect(editorPre.get("background")).toBe("transparent");

    parity(".tiptap .sd-cb-head", ".sd-cb-head", [
      "display",
      "align-items",
      "gap",
      "padding",
      "background",
      "border-bottom",
      "font-family",
      "font-size",
      "font-weight",
      "letter-spacing",
    ]);
    parity(".tiptap .sd-cb-lang", ".sd-cb-lang", [
      "display",
      "align-items",
      "gap",
      "color",
    ]);
    parity(".tiptap .sd-cb-lang .sd-icon", ".sd-cb-lang .sd-icon", ["color"]);
    parity(".tiptap .sd-cb-lang > span:empty", ".sd-cb-lang > span:empty", [
      "display",
    ]);
    parity(".tiptap .sd-cb-head .sd-copy", ".sd-cb-head .sd-copy", [
      "position",
      "margin-left",
    ]);
    parity(".tiptap .sd-copy", ".sd-copy", [
      "width",
      "height",
      "display",
      "align-items",
      "justify-content",
      "color",
      "background",
      "border",
      "border-radius",
      "cursor",
      "padding",
    ]);
    parity(".tiptap .sd-copy:hover", ".sd-copy:hover", [
      "color",
      "border-color",
    ]);
    parity(".tiptap .sd-copy.sd-copied", ".sd-copy.sd-copied", [
      "color",
      "border-color",
    ]);
    parity(".tiptap .sd-copy .sd-icon", ".sd-copy .sd-icon", [
      "pointer-events",
    ]);
  });

  it("mirrors every published Pygments token class from ScriptoriumStyle", () => {
    const palette = (name: string) => {
      const value = themeVariables.get(name);
      if (value === undefined)
        throw new Error(`missing theme variable ${name}`);
      return normalizedColor(value);
    };
    const roles = {
      kw: palette("--sd-syn-kw"),
      str: palette("--sd-syn-str"),
      com: palette("--sd-syn-com"),
      fn: palette("--sd-syn-fn"),
      err: palette("--sd-err"),
      ok: palette("--sd-ok"),
      ink: palette("--sd-ink"),
      surface: palette("--sd-surface"),
      codeBg: palette("--sd-code-bg"),
    } as const;
    type Role = keyof typeof roles;
    interface ExpectedTokenStyle {
      color?: Role;
      fontStyle?: string;
      fontWeight?: string;
      backgroundColor?: Role;
    }
    const groups: Array<{
      classes: readonly string[];
      style: ExpectedTokenStyle;
    }> = [
      {
        classes: ["c", "ch", "cm", "c1", "cs"],
        style: { color: "com", fontStyle: "italic" },
      },
      {
        classes: ["cp", "cpf"],
        style: { color: "str", fontStyle: "italic" },
      },
      {
        classes: ["err", "gd", "gr", "n-Deleted"],
        style: { color: "err" },
      },
      {
        classes: ["k", "kc", "kd", "kn", "kp", "kr", "kt", "gh", "nt"],
        style: { color: "kw" },
      },
      { classes: ["ge"], style: { color: "ink", fontStyle: "italic" } },
      { classes: ["gs"], style: { color: "ink", fontWeight: "bold" } },
      { classes: ["gi", "n-Inserted"], style: { color: "ok" } },
      { classes: ["gu"], style: { color: "fn" } },
      {
        classes: [
          "m",
          "s",
          "mb",
          "mf",
          "mh",
          "mi",
          "mo",
          "sa",
          "sb",
          "sc",
          "dl",
          "sd",
          "s2",
          "se",
          "sh",
          "si",
          "sx",
          "sr",
          "s1",
          "ss",
          "il",
        ],
        style: { color: "str" },
      },
      {
        classes: ["na", "nb", "nc", "nd", "ne", "nf", "nn", "bp", "fm"],
        style: { color: "fn" },
      },
    ];
    const expected = new Map<string, ExpectedTokenStyle>([
      ["hll", { backgroundColor: "surface" }],
    ]);
    for (const group of groups) {
      for (const tokenClass of group.classes) {
        expect(expected.has(tokenClass), `duplicate ${tokenClass}`).toBe(false);
        expected.set(tokenClass, group.style);
      }
    }
    expect(expected.size).toBe(56);

    const tokenRules = rules.filter((rule) =>
      /^\.tiptap \.sd-cb \.[A-Za-z0-9_-]+$/.test(rule.selector),
    );
    expect(tokenRules).toHaveLength(expected.size);
    for (const rule of tokenRules) {
      const tokenClass = rule.selector.slice(".tiptap .sd-cb .".length);
      expect(
        expected.has(tokenClass),
        `unexpected token class ${tokenClass}`,
      ).toBe(true);
      const style = expected.get(tokenClass);
      if (!style) continue;
      const actual = declarations(rule.body);
      const expectedDeclarations = new Map<string, string>();
      if (style.color) expectedDeclarations.set("color", roles[style.color]);
      if (style.fontStyle) {
        expectedDeclarations.set("font-style", style.fontStyle);
      }
      if (style.fontWeight) {
        expectedDeclarations.set("font-weight", style.fontWeight);
      }
      if (style.backgroundColor) {
        expect(actual.get("background-color")).toBe(
          roles[style.backgroundColor],
        );
        expectedDeclarations.set(
          "background-color",
          roles[style.backgroundColor],
        );
      }
      expect([...actual.keys()].sort(), tokenClass).toEqual(
        [...expectedDeclarations.keys()].sort(),
      );
      for (const [property, value] of expectedDeclarations) {
        const actualValue =
          property === "color" || property === "background-color"
            ? normalizedColor(actual.get(property) ?? "")
            : actual.get(property);
        expect(actualValue, `${tokenClass} { ${property} }`).toBe(value);
      }
    }
    for (const tokenClass of expected.keys()) {
      expect(
        rules.some((rule) => rule.selector === `.tiptap .sd-cb .${tokenClass}`),
        `missing token class .${tokenClass}`,
      ).toBe(true);
    }
    expect(
      normalizedColor(
        declaration(rules, ".tiptap .sd-cb", "background", "editor"),
      ),
    ).toBe(roles.codeBg);
  });

  it("pins published alignment classes and scoped section-heading rules to editor parity", () => {
    for (const value of ["left", "center", "right", "justify"]) {
      const themeSelector = [
        `.sd-article p.sd-align-${value}`,
        `.sd-article .line-block.sd-align-${value}`,
        `.sd-article :is(h1, h2, h3, h4, h5, h6).sd-align-${value}`,
        `.sd-article section.sd-align-${value} > :is(h1, h2, h3, h4, h5, h6)`,
      ].join(", ");
      const themeRule = themeRules.find((rule) =>
        rule.selector.includes(`.sd-article p.sd-align-${value}`),
      );
      expect(themeRule?.selector, `${value} published selector`).toBe(
        themeSelector,
      );
      expect(declarations(themeRule?.body ?? "").get("text-align")).toBe(value);
      expect(
        declaration(
          rules,
          `.tiptap .sd-align-${value}`,
          "text-align",
          "editor",
        ),
      ).toBe(value);
    }

    const themeAlignmentRules = themeRules.filter((rule) =>
      rule.selector.includes("sd-align-"),
    );
    const editorAlignmentRules = rules.filter((rule) =>
      rule.selector.includes("sd-align-"),
    );
    expect(themeAlignmentRules).toHaveLength(4);
    expect(editorAlignmentRules).toHaveLength(4);
    for (const rule of editorAlignmentRules) {
      expect(rule.selector).toMatch(
        /^\.tiptap \.sd-align-(left|center|right|justify)$/,
      );
      expect(rule.selector).not.toMatch(/\bp\b|\bsection\b|\bh[1-6]\b/);
    }
    // The exact published selectors asserted above only target paragraphs,
    // line-blocks, headings, and the direct heading child of an aligned
    // section — never section body content.
    for (const rule of themeAlignmentRules) {
      expect(rule.selector).not.toMatch(/section\.sd-align-\w+\s+p\b/);
    }
  });

  it("mirrors all 187 bounded paragraph formatting classes with scoped selectors", () => {
    expect(PARAGRAPH_FORMAT_CLASS_TABLE.size).toBe(187);
    const formatPrefix =
      /\.sd-(?:indent-start|indent-end|text-indent|space-before|space-after|line-height(?:-at-least|-exact)?)-/;
    const themeFormatRules = themeRules.filter((rule) =>
      formatPrefix.test(rule.selector),
    );
    const editorFormatRules = rules.filter(
      (rule) =>
        rule.selector.startsWith(".tiptap .sd-") &&
        formatPrefix.test(rule.selector),
    );
    expect(themeFormatRules).toHaveLength(187);
    expect(editorFormatRules).toHaveLength(187);

    for (const [token, { attr, value }] of PARAGRAPH_FORMAT_CLASS_TABLE) {
      const isTextIndent = attr === "textIndent";
      const themeSelector = isTextIndent
        ? [
            `.sd-article p.${token}`,
            `.sd-article :is(h1, h2, h3, h4, h5, h6).${token}`,
            `.sd-article section.${token} > :is(h1, h2, h3, h4, h5, h6)`,
            `.sd-article .line-block.${token} > .line:first-child`,
          ].join(", ")
        : [
            `.sd-article p.${token}`,
            `.sd-article .line-block.${token}`,
            `.sd-article :is(h1, h2, h3, h4, h5, h6).${token}`,
            `.sd-article section.${token} > :is(h1, h2, h3, h4, h5, h6)`,
          ].join(", ");
      const expectedTheme = themeRules.filter(
        (rule) => rule.selector === themeSelector,
      );
      expect(expectedTheme, `${token} published rule`).toHaveLength(1);
      const themeDeclarations = declarations(expectedTheme[0]?.body ?? "");
      const expectedDeclarations = new Map<string, string>();
      if (attr === "indentStart") {
        expectedDeclarations.set("margin-inline-start", `${value}rem`);
      } else if (attr === "indentEnd") {
        expectedDeclarations.set("margin-inline-end", `${value}rem`);
      } else if (attr === "textIndent") {
        expectedDeclarations.set("text-indent", `${value}rem`);
      } else if (attr === "spaceBefore") {
        expectedDeclarations.set("margin-top", "0");
        expectedDeclarations.set("padding-top", `${value}rem`);
      } else if (attr === "spaceAfter") {
        expectedDeclarations.set("margin-bottom", "0");
        expectedDeclarations.set("padding-bottom", `${value}rem`);
      } else if (attr === "lineHeightAtLeast") {
        expectedDeclarations.set("line-height", `max(${value}rem, 1.2em)`);
      } else if (attr === "lineHeightExact") {
        expectedDeclarations.set("line-height", `${value}rem`);
      } else {
        expectedDeclarations.set("line-height", `${value}`);
      }
      expect([...themeDeclarations.entries()].sort()).toEqual(
        [...expectedDeclarations.entries()].sort(),
      );

      const editorRule = rules.filter(
        (rule) => rule.selector === `.tiptap .${token}`,
      );
      expect(editorRule, `${token} editor rule`).toHaveLength(1);
      expect(
        [...declarations(editorRule[0]?.body ?? "").entries()].sort(),
      ).toEqual([...expectedDeclarations.entries()].sort());
    }

    for (const rule of themeFormatRules) {
      expect(rule.selector).toMatch(
        /\.sd-article section\.sd-[\w-]+ > :is\(h1, h2, h3, h4, h5, h6\)/,
      );
      expect(rule.selector).not.toMatch(/section\.sd-[\w-]+\s+p\b/);
    }
    for (const rule of editorFormatRules) {
      expect(rule.selector).toMatch(/^\.tiptap \.sd-[\w-]+$/);
    }
    for (const token of PARAGRAPH_FORMAT_CLASS_TABLE.keys()) {
      if (PARAGRAPH_FORMAT_CLASS_TABLE.get(token)?.attr === "textIndent") {
        const rule = themeRules.find(
          (candidate) =>
            candidate.selector ===
            [
              `.sd-article p.${token}`,
              `.sd-article :is(h1, h2, h3, h4, h5, h6).${token}`,
              `.sd-article section.${token} > :is(h1, h2, h3, h4, h5, h6)`,
              `.sd-article .line-block.${token} > .line:first-child`,
            ].join(", "),
        );
        expect(rule?.selector).toContain(
          `.line-block.${token} > .line:first-child`,
        );
        expect(rule?.selector).not.toContain(`.line-block.${token},`);
      }
    }
  });

  it("styles Special indent controls like line-spacing controls and other active toolbar buttons", () => {
    const declarationsFor = (selector: string) => {
      const found = new Map<string, string>();
      for (const rule of rules) {
        const selectors = rule.selector.split(",").map((part) => part.trim());
        if (!selectors.includes(selector)) continue;
        for (const [property, value] of declarations(rule.body)) {
          found.set(property, value);
        }
      }
      expect(found.size, selector).toBeGreaterThan(0);
      return found;
    };
    const sortedEntries = (selector: string) =>
      [...declarationsFor(selector).entries()].sort();

    const activeTool = sortedEntries(".tool-button.active");
    expect(activeTool.length).toBeGreaterThan(0);
    expect(sortedEntries(".special-indent-trigger.active")).toEqual(activeTool);
    expect(sortedEntries(".line-spacing-trigger.active")).toEqual(activeTool);
    expect(sortedEntries(".special-indent-trigger")).toEqual(
      sortedEntries(".line-spacing-trigger"),
    );
    for (const state of [":hover", '[data-state="open"]']) {
      expect(sortedEntries(`.special-indent-trigger${state}`)).toEqual(
        sortedEntries(`.line-spacing-trigger${state}`),
      );
    }

    const spacingMenu = declarationsFor(".spacing-menu-content");
    const specialMenu = declarationsFor(".special-indent-menu-content");
    expect(spacingMenu.get("background")).toBe("var(--surface)");
    expect(specialMenu.get("background")).toBe(spacingMenu.get("background"));
    for (const property of [
      "z-index",
      "display",
      "gap",
      "padding",
      "border",
      "border-radius",
      "box-shadow",
    ]) {
      expect(specialMenu.get(property), property).toBe(
        spacingMenu.get(property),
      );
    }
    expect(specialMenu.get("min-width")).toBe("160px");
    expect(spacingMenu.get("min-width")).toBe("240px");
  });
});

describe("editorial panel and paragraph dialog CSS contracts (0053)", () => {
  const editorBlockDeclarations = (selector: string) =>
    declarations(blocksIn(rules, selector, "editor")[0] ?? "");

  function mediaBlock(maxWidth: number): string {
    const marker = `@media (max-width: ${maxWidth}px)`;
    const start = css.indexOf(marker);
    expect(start, marker).toBeGreaterThanOrEqual(0);
    const open = css.indexOf("{", start);
    let depth = 0;
    for (let index = open; index < css.length; index += 1) {
      const char = css[index];
      if (char === "{") depth += 1;
      if (char === "}") {
        depth -= 1;
        if (depth === 0) return css.slice(open + 1, index);
      }
    }
    throw new Error(`unterminated ${marker} block`);
  }

  it("keeps the panel header fixed, the body scrollable, and animates collapse like the published sidebar", () => {
    const layout = editorBlockDeclarations(".editor-layout");
    expect(layout.get("display")).toBe("grid");
    expect(layout.get("transition")).toBe("grid-template-columns 0.22s ease");
    expect(
      declaration(
        rules,
        ".editor-layout.panel-collapsed",
        "grid-template-columns",
        "editor",
      ),
    ).toBe("0 minmax(0, 1fr)");
    expect(
      declaration(
        rules,
        ".editor-layout.panel-collapsed.with-history",
        "grid-template-columns",
        "editor",
      ),
    ).toBe("0 minmax(0, 1fr) 320px");

    const panel = editorBlockDeclarations(".tree-panel");
    expect(panel.get("display")).toBe("flex");
    expect(panel.get("flex-direction")).toBe("column");
    expect(panel.get("overflow")).toBe("hidden");
    expect(panel.get("min-width")).toBe("0");
    expect(panel.get("min-height")).toBe("0");

    const head = editorBlockDeclarations(".tree-panel .tree-head");
    expect(head.get("flex")).toBe("0 0 auto");
    const body = editorBlockDeclarations(".tree-body");
    expect(body.get("flex")).toBe("1");
    expect(body.get("min-width")).toBe("0");
    expect(body.get("min-height")).toBe("0");
    expect(body.get("overflow")).toBe("auto");

    const collapsed = editorBlockDeclarations(
      ".editor-layout.panel-collapsed .tree-panel",
    );
    expect(collapsed.get("border-right-width")).toBe("0");
    expect(collapsed.get("visibility")).toBe("hidden");
    expect(collapsed.get("transition")).toBe("visibility 0s linear 0.22s");
  });

  it("styles the floating expand control as an inset elevated 34px overlay below dialogs", () => {
    const viewport = editorBlockDeclarations(".editor-viewport");
    expect(viewport.get("position")).toBe("relative");
    expect(viewport.get("display")).toBe("flex");
    expect(viewport.get("min-height")).toBe("0");
    expect(viewport.get("min-width")).toBe("0");
    expect(editorBlockDeclarations(".editor-scroll").get("overflow-y")).toBe(
      "auto",
    );

    const expand = editorBlockDeclarations(".panel-expand-toggle");
    expect(expand.get("position")).toBe("absolute");
    expect(expand.get("top")).toBe("0.65rem");
    expect(expand.get("left")).toBe("0.65rem");
    expect(expand.get("width")).toBe("34px");
    expect(expand.get("height")).toBe("34px");
    expect(expand.get("background")).toBe("var(--surface)");
    expect(expand.get("border-color")).toBe("var(--line-strong)");
    expect(expand.get("border-radius")).toBe("9px");
    expect(expand.get("box-shadow")).toBe("var(--shadow-sm)");
    expect(Number(expand.get("z-index"))).toBeLessThan(60);

    const hover = editorBlockDeclarations(".panel-expand-toggle:hover");
    expect(hover.get("border-color")).toBe("var(--accent)");
    expect(hover.get("background")).toBe("var(--surface-2)");
    expect(hover.get("color")).toBe("var(--accent-strong)");

    const focusRule = rules.find((rule) =>
      rule.selector
        .split(",")
        .map((selector) => selector.trim())
        .includes(".panel-toggle:focus-visible"),
    );
    expect(focusRule).toBeDefined();
    expect(declarations(focusRule?.body ?? "").get("outline")).toBe(
      "2px solid var(--accent)",
    );
  });

  it("hides panel toggles and keeps the stacked panel visible at narrow widths", () => {
    const mobile = mediaBlock(760);
    expect(mobile).toMatch(
      /\.editor-layout\.panel-collapsed,\s*\.editor-layout\.panel-collapsed\.with-history\s*\{[^}]*grid-template-columns:\s*1fr;/,
    );
    expect(mobile).toMatch(
      /\.editor-layout\.panel-collapsed \.tree-panel\s*\{[^}]*visibility:\s*visible;/,
    );
    expect(mobile).toMatch(
      /\.panel-collapse-toggle,\s*\.panel-expand-toggle\s*\{[^}]*display:\s*none;/,
    );
  });

  it("styles the wider paragraph dialog with stable message slots, symmetric divider spacing, and a narrow single column", () => {
    expect(
      declaration(rules, ".dialog-content.paragraph-dialog", "width", "editor"),
    ).toBe("min(720px, calc(100vw - 2rem))");

    expect(
      declaration(rules, ".paragraph-dialog-section", "margin-top", "editor"),
    ).toBe("0");
    const divider = editorBlockDeclarations(
      ".paragraph-dialog-section + .paragraph-dialog-section",
    );
    expect(divider.get("margin-top")).toBe("1rem");
    expect(divider.get("padding-top")).toBe("1rem");
    expect(divider.get("border-top")).toBe("1px solid var(--line)");
    expect(divider.get("margin-top")).toBe(divider.get("padding-top"));

    const grid = editorBlockDeclarations(".paragraph-dialog-grid");
    expect(grid.get("grid-template-columns")).toBe("repeat(2, minmax(0, 1fr))");
    const message = editorBlockDeclarations(
      ".paragraph-dialog-field .paragraph-dialog-message",
    );
    expect(message.get("display")).toBe("block");
    expect(message.get("height")).toBe("1.35em");
    expect(message.get("line-height")).toBe("1.35");
    expect(message.get("overflow")).toBe("hidden");

    const narrow = mediaBlock(720);
    expect(narrow).toMatch(
      /\.paragraph-dialog-grid\s*\{[^}]*grid-template-columns:\s*1fr;/,
    );
    expect(narrow).toMatch(
      /\.paragraph-dialog-field \.paragraph-dialog-message\s*\{[^}]*height:\s*2\.7em;/,
    );
  });

  it("pins list marker geometry, vector masks, depth cycles, explicit styles, marker formatting, and split-button chrome", () => {
    expect(
      declaration(rules, ".tiptap ul, .tiptap ol", "list-style", "editor"),
    ).toBe("none");
    expect(
      declaration(themeRules, ".sd-article :is(ul, ol)", "list-style", "theme"),
    ).toBe("none");
    expect(
      declaration(rules, ".tiptap ul, .tiptap ol", "margin", "editor"),
    ).toBe("0 0 16px");
    expect(
      normalizedCssValue(
        declaration(themeRules, ".sd-article :is(ul, ol)", "margin", "theme"),
      ),
    ).toBe("0 0 16px");
    expect(
      declaration(rules, ".tiptap ul, .tiptap ol", "padding-left", "editor"),
    ).toBe("0");
    expect(
      declaration(
        themeRules,
        ".sd-article :is(ul, ol)",
        "padding-left",
        "theme",
      ),
    ).toBe("0");
    expect(
      declaration(rules, ".tiptap li > :is(ul, ol)", "padding-left", "editor"),
    ).toBe("32px");
    expect(
      normalizedCssValue(
        declaration(
          themeRules,
          ".sd-article li > :is(ul, ol)",
          "padding-left",
          "theme",
        ),
      ),
    ).toBe("32px");
    for (const property of [
      "--sd-list-marker-gap",
      "--sd-list-marker-size",
    ] as const) {
      expect(
        declaration(rules, ".tiptap ul, .tiptap ol", property, "editor"),
        property,
      ).toBe(
        declaration(themeRules, ".sd-article :is(ul, ol)", property, "theme"),
      );
    }
    expect(
      declaration(
        rules,
        ".tiptap ul, .tiptap ol",
        "--sd-list-marker-gap",
        "editor",
      ),
    ).toBe("0.45em");
    expect(
      declaration(
        rules,
        ".tiptap ul, .tiptap ol",
        "--sd-list-marker-size",
        "editor",
      ),
    ).toBe("0.72em");

    for (const [property, expected] of [
      ["grid-column", "1"],
      ["grid-row", "1"],
      ["text-align", "left"],
      ["white-space", "nowrap"],
      ["font-variant-numeric", "tabular-nums"],
      ["pointer-events", "none"],
    ] as const) {
      expect(
        declaration(rules, ".tiptap li::before", property, "editor"),
        property,
      ).toBe(expected);
      expect(
        declaration(themeRules, ".sd-article li::before", property, "theme"),
        property,
      ).toBe(expected);
    }

    for (const [property, expected] of [
      ["display", "grid"],
      ["grid-template-columns", "max-content minmax(0, 1fr)"],
      ["column-gap", "var(--sd-list-marker-gap)"],
      ["align-items", "start"],
      ["position", "relative"],
    ] as const) {
      expect(
        declaration(rules, ".tiptap li", property, "editor"),
        property,
      ).toBe(expected);
      expect(
        declaration(themeRules, ".sd-article li", property, "theme"),
        property,
      ).toBe(expected);
    }
    expect(declaration(rules, ".tiptap li", "margin-bottom", "editor")).toBe(
      "0",
    );
    expect(
      normalizedCssValue(
        declaration(themeRules, ".sd-article li", "margin", "theme"),
      ),
    ).toBe("0");
    expect(
      declaration(rules, ".tiptap li > p", "margin-bottom", "editor"),
    ).toBe("4px");
    expect(
      normalizedCssValue(
        declaration(themeRules, ".sd-article li > p", "margin-bottom", "theme"),
      ),
    ).toBe("4px");
    for (const [source, selector, label] of [
      [rules, ".tiptap li > *", "editor"],
      [themeRules, ".sd-article li > *", "theme"],
    ] as const) {
      expect(declaration(source, selector, "grid-column", label)).toBe("2");
      expect(declaration(source, selector, "min-width", label)).toBe("0");
    }
    for (const [source, selector, label] of [
      [rules, ".tiptap ol > li", "editor"],
      [themeRules, ".sd-article ol > li", "theme"],
    ] as const) {
      expect(declaration(source, selector, "counter-increment", label)).toBe(
        "list-item",
      );
    }
    for (const [source, selector, label] of [
      [rules, ".tiptap li:last-child > :last-child", "editor"],
      [themeRules, ".sd-article li:last-child > :last-child", "theme"],
    ] as const) {
      expect(declaration(source, selector, "margin-bottom", label)).toBe("0");
    }

    for (const [source, selector, label] of [
      [rules, ".tiptap ol > li::before", "editor"],
      [themeRules, ".sd-article ol > li::before", "theme"],
    ] as const) {
      const orderedMarker = combinedDeclarations(source, selector, label);
      expect(orderedMarker.get("content")).toBe(
        'counter(list-item, decimal) "."',
      );
      for (const property of ["position", "right", "left", "top"] as const) {
        expect(orderedMarker.has(property), property).toBe(false);
      }
    }

    const bulletGeometry = [
      "content",
      "margin-top",
      "width",
      "height",
      "background",
      "-webkit-mask",
      "mask",
      "--sd-list-marker-mask",
    ] as const;
    for (const property of bulletGeometry) {
      expect(
        declaration(rules, ".tiptap ul > li::before", property, "editor"),
        property,
      ).toBe(
        declaration(
          themeRules,
          ".sd-article ul > li::before",
          property,
          "theme",
        ),
      );
    }
    for (const [source, selector, label] of [
      [rules, ".tiptap ul > li::before", "editor"],
      [themeRules, ".sd-article ul > li::before", "theme"],
    ] as const) {
      const bulletMarker = combinedDeclarations(source, selector, label);
      for (const property of ["position", "top", "right", "left"] as const) {
        expect(bulletMarker.has(property), property).toBe(false);
      }
    }
    expect(
      declaration(rules, ".tiptap ul > li::before", "content", "editor"),
    ).toBe('""');
    expect(
      declaration(rules, ".tiptap ul > li::before", "margin-top", "editor"),
    ).toBe("calc((1.65em - var(--sd-list-marker-size)) / 2)");
    expect(
      declaration(rules, ".tiptap ul > li::before", "width", "editor"),
    ).toBe("var(--sd-list-marker-size)");
    expect(
      declaration(rules, ".tiptap ul > li::before", "height", "editor"),
    ).toBe("var(--sd-list-marker-size)");
    expect(
      declaration(rules, ".tiptap ul > li::before", "background", "editor"),
    ).toBe("currentColor");
    expect(
      declaration(rules, ".tiptap ul > li::before", "-webkit-mask", "editor"),
    ).toBe("var(--sd-list-marker-mask) center / contain no-repeat");
    expect(
      declaration(rules, ".tiptap ul > li::before", "mask", "editor"),
    ).toBe("var(--sd-list-marker-mask) center / contain no-repeat");

    const masks = new Set<string>();
    for (const style of BULLET_LIST_STYLES) {
      const maskVariable = `--sd-bullet-mask-${style.token.slice("bullet-".length)}`;
      const editorMask = editorVariables.get(maskVariable);
      const themeMask = themeVariables.get(maskVariable);
      expect(editorMask, maskVariable).toBe(themeMask);
      expect(editorMask, maskVariable).toContain('url("data:image/svg+xml,');
      expect(editorMask, maskVariable).toContain("viewBox='0 0 16 16'");
      masks.add(editorMask ?? "");
    }
    expect(masks.size).toBe(BULLET_LIST_STYLES.length);

    const autoBulletMarkers: Array<[string, string, string]> = [
      [".tiptap ul > li::before", ".sd-article ul > li::before", "disc"],
      [
        ".tiptap ul.sd-depth-2 > li::before",
        ".sd-article ul.sd-depth-2 > li::before",
        "circle",
      ],
      [
        ".tiptap ul.sd-depth-3 > li::before",
        ".sd-article ul.sd-depth-3 > li::before",
        "square",
      ],
    ];
    for (const [editorSelector, themeSelector, mask] of autoBulletMarkers) {
      const expected = `var(--sd-bullet-mask-${mask})`;
      expect(
        declaration(rules, editorSelector, "--sd-list-marker-mask", "editor"),
        editorSelector,
      ).toBe(expected);
      expect(
        declaration(
          themeRules,
          themeSelector,
          "--sd-list-marker-mask",
          "theme",
        ),
        themeSelector,
      ).toBe(expected);
    }

    const autoOrderedMarkers: Array<[string, string, string]> = [
      [
        ".tiptap ol > li::before",
        ".sd-article ol > li::before",
        'counter(list-item, decimal) "."',
      ],
      [
        ".tiptap ol.sd-depth-2 > li::before",
        ".sd-article ol.sd-depth-2 > li::before",
        'counter(list-item, lower-alpha) "."',
      ],
      [
        ".tiptap ol.sd-depth-3 > li::before",
        ".sd-article ol.sd-depth-3 > li::before",
        'counter(list-item, lower-roman) "."',
      ],
    ];
    for (const [
      editorSelector,
      themeSelector,
      expected,
    ] of autoOrderedMarkers) {
      expect(
        declaration(rules, editorSelector, "content", "editor"),
        editorSelector,
      ).toBe(expected);
      expect(
        declaration(themeRules, themeSelector, "content", "theme"),
        themeSelector,
      ).toBe(expected);
    }

    const lastRuleFor = (source: Rule[], selectors: string[]): number =>
      Math.max(
        ...selectors.map((selector) =>
          source.findIndex((rule) => rule.selector === selector),
        ),
      );
    const lastDepthRule = {
      bullet: lastRuleFor(rules, [
        ".tiptap ul.sd-depth-2 > li::before",
        ".tiptap ul.sd-depth-3 > li::before",
      ]),
      ordered: lastRuleFor(rules, [
        ".tiptap ol.sd-depth-2 > li::before",
        ".tiptap ol.sd-depth-3 > li::before",
      ]),
    };
    const lastThemeDepthRule = {
      bullet: lastRuleFor(themeRules, [
        ".sd-article ul.sd-depth-2 > li::before",
        ".sd-article ul.sd-depth-3 > li::before",
      ]),
      ordered: lastRuleFor(themeRules, [
        ".sd-article ol.sd-depth-2 > li::before",
        ".sd-article ol.sd-depth-3 > li::before",
      ]),
    };

    for (const style of BULLET_LIST_STYLES) {
      const editorSelector = `.tiptap ul.sd-list-${style.token} > li::before`;
      const themeSelector = `.sd-article ul.sd-list-${style.token} > li::before`;
      const expectedMask = `var(--sd-bullet-mask-${style.token.slice("bullet-".length)})`;
      expect(
        declaration(rules, editorSelector, "--sd-list-marker-mask", "editor"),
        editorSelector,
      ).toBe(expectedMask);
      expect(
        declaration(
          themeRules,
          themeSelector,
          "--sd-list-marker-mask",
          "theme",
        ),
        themeSelector,
      ).toBe(expectedMask);
      expect(
        rules.findIndex((rule) => rule.selector === editorSelector),
        editorSelector,
      ).toBeGreaterThan(lastDepthRule.bullet);
      expect(
        themeRules.findIndex((rule) => rule.selector === themeSelector),
        themeSelector,
      ).toBeGreaterThan(lastThemeDepthRule.bullet);
    }

    for (const style of ORDERED_LIST_STYLES) {
      const editorSelector = `.tiptap ol.sd-list-${style.token} > li::before`;
      const themeSelector = `.sd-article ol.sd-list-${style.token} > li::before`;
      const content = declaration(rules, editorSelector, "content", "editor");
      expect(content, editorSelector).toBe(
        declaration(themeRules, themeSelector, "content", "theme"),
      );
      const counter = `counter(list-item, ${style.family})`;
      expect(content, editorSelector).toContain(counter);
      if (style.delimiter === "period") {
        expect(content, editorSelector).toBe(`${counter} "."`);
      } else if (style.delimiter === "paren") {
        expect(content, editorSelector).toBe(`${counter} ")"`);
      } else {
        expect(content, editorSelector).toBe(`"(" ${counter} ")"`);
      }
      expect(
        rules.findIndex((rule) => rule.selector === editorSelector),
        editorSelector,
      ).toBeGreaterThan(lastDepthRule.ordered);
      expect(
        themeRules.findIndex((rule) => rule.selector === themeSelector),
        themeSelector,
      ).toBeGreaterThan(lastThemeDepthRule.ordered);
    }

    for (const [trait, property, value] of [
      ["bold", "font-weight", "700"],
      ["italic", "font-style", "italic"],
      ["underline", "text-decoration", "underline"],
    ] as const) {
      const editorSelector = `.tiptap li.sd-list-marker-${trait}::before`;
      const themeSelector = `.sd-article li.sd-list-marker-${trait}::before`;
      expect(
        declaration(rules, editorSelector, property, "editor"),
        editorSelector,
      ).toBe(value);
      expect(
        declaration(themeRules, themeSelector, property, "theme"),
        themeSelector,
      ).toBe(value);
    }

    for (const [property, value] of [
      [
        "filter",
        "drop-shadow(0.02em 0 0 currentColor) drop-shadow(-0.02em 0 0 currentColor)",
      ],
    ] as const) {
      const editorSelector = ".tiptap ul > li.sd-list-marker-bold::before";
      const themeSelector = ".sd-article ul > li.sd-list-marker-bold::before";
      expect(
        declaration(rules, editorSelector, property, "editor"),
        editorSelector,
      ).toBe(value);
      expect(
        declaration(themeRules, themeSelector, property, "theme"),
        themeSelector,
      ).toBe(value);
    }
    expect(
      declaration(
        rules,
        ".tiptap ul > li.sd-list-marker-italic::before",
        "transform",
        "editor",
      ),
    ).toBe("skewX(-12deg)");
    expect(
      declaration(
        themeRules,
        ".sd-article ul > li.sd-list-marker-italic::before",
        "transform",
        "theme",
      ),
    ).toBe("skewX(-12deg)");

    for (const property of [
      "content",
      "position",
      "top",
      "left",
      "width",
      "height",
      "background",
      "pointer-events",
    ] as const) {
      expect(
        declaration(
          rules,
          ".tiptap ul > li.sd-list-marker-underline::after",
          property,
          "editor",
        ),
        property,
      ).toBe(
        declaration(
          themeRules,
          ".sd-article ul > li.sd-list-marker-underline::after",
          property,
          "theme",
        ),
      );
    }
    expect(
      declaration(
        rules,
        ".tiptap ul > li.sd-list-marker-underline::after",
        "top",
        "editor",
      ),
    ).toBe("calc((1.65em + var(--sd-list-marker-size)) / 2 + 0.08em)");
    expect(
      declaration(
        rules,
        ".tiptap ul > li.sd-list-marker-underline::after",
        "left",
        "editor",
      ),
    ).toBe("0");

    expect(
      declaration(
        rules,
        ".list-style-menu-item:focus-visible",
        "outline",
        "editor",
      ),
    ).toBe("2px solid var(--accent)");
    expect(
      declaration(
        rules,
        ".list-style-grid-bullet",
        "grid-template-columns",
        "editor",
      ),
    ).toBe("repeat(5, minmax(34px, 1fr))");
    expect(
      declaration(
        rules,
        ".list-style-grid-ordered",
        "grid-template-columns",
        "editor",
      ),
    ).toBe("repeat(3, minmax(56px, 1fr))");

    expect(
      declaration(rules, ".list-style-preview-bullet", "display", "editor"),
    ).toBe("inline-block");
    expect(
      declaration(rules, ".list-style-preview-bullet", "width", "editor"),
    ).toBe("0.72em");
    expect(
      declaration(rules, ".list-style-preview-bullet", "height", "editor"),
    ).toBe("0.72em");
    expect(
      declaration(rules, ".list-style-preview-bullet", "background", "editor"),
    ).toBe("currentColor");
    expect(
      declaration(
        rules,
        ".list-style-preview-bullet",
        "-webkit-mask",
        "editor",
      ),
    ).toBe("var(--sd-list-marker-mask) center / contain no-repeat");
    expect(
      declaration(rules, ".list-style-preview-bullet", "mask", "editor"),
    ).toBe("var(--sd-list-marker-mask) center / contain no-repeat");
    for (const style of BULLET_LIST_STYLES) {
      const selector = `.list-style-preview-${style.token}`;
      expect(
        declaration(rules, selector, "--sd-list-marker-mask", "editor"),
        selector,
      ).toBe(`var(--sd-bullet-mask-${style.token.slice("bullet-".length)})`);
    }

    const shell = combinedDeclarations(rules, ".list-split-button", "editor");
    expect(shell.get("display")).toBe("inline-flex");
    expect(shell.get("align-items")).toBe("stretch");
    expect(shell.get("height")).toBe("30px");
    expect(shell.get("border")).toBe("1px solid var(--line)");
    expect(shell.get("border-radius")).toBe("6px");
    expect(shell.get("background")).toBe("var(--surface)");
    expect(shell.get("color")).toBe("var(--ink-soft)");
    const activeShell = combinedDeclarations(
      rules,
      ".list-split-button.active",
      "editor",
    );
    expect(activeShell.get("border-color")).toBe("#c7dccf");
    expect(activeShell.get("background")).toBe("var(--accent-soft)");
    expect(activeShell.get("color")).toBe("var(--accent-strong)");
    expect(
      declaration(
        rules,
        ".line-spacing-trigger, .special-indent-trigger",
        "height",
        "editor",
      ),
    ).toBe("30px");
    expect(
      declaration(
        rules,
        ".line-spacing-trigger, .special-indent-trigger",
        "border",
        "editor",
      ),
    ).toBe("1px solid var(--line)");
    expect(
      declaration(
        rules,
        ".line-spacing-trigger.active, .special-indent-trigger.active",
        "background",
        "editor",
      ),
    ).toBe("var(--accent-soft)");

    const mainSegment = combinedDeclarations(
      rules,
      ".list-split-button .list-main-button",
      "editor",
    );
    expect(mainSegment.get("width")).toBe("30px");
    expect(mainSegment.get("height")).toBe("100%");
    expect(mainSegment.get("border")).toBe("0");
    expect(mainSegment.get("border-radius")).toBe("5px 0 0 5px");
    expect(mainSegment.get("background")).toBe("transparent");

    const dropdownSegment = combinedDeclarations(
      rules,
      ".list-style-trigger",
      "editor",
    );
    expect(dropdownSegment.get("width")).toBe("16px");
    expect(dropdownSegment.get("height")).toBe("100%");
    expect(dropdownSegment.get("border")).toBe("0");
    expect(dropdownSegment.get("border-left")).toBe("1px solid var(--line)");
    expect(dropdownSegment.get("border-radius")).toBe("0 5px 5px 0");
    expect(dropdownSegment.get("background")).toBe("transparent");
    expect(dropdownSegment.get("color")).toBe("inherit");
  });

  it("keeps both list families in a flush per-item grid with fixed marker gap and nested indentation", () => {
    for (const [
      source,
      rootListSelector,
      orderedRootListSelector,
      nestedListSelector,
      itemSelector,
      contentSelector,
      markerSelector,
      orderedItemSelector,
      orderedMarkerSelector,
      bulletSelector,
      label,
    ] of [
      [
        rules,
        ".tiptap ul, .tiptap ol",
        ".tiptap ol",
        ".tiptap li > :is(ul, ol)",
        ".tiptap li",
        ".tiptap li > *",
        ".tiptap li::before",
        ".tiptap ol > li",
        ".tiptap ol > li::before",
        ".tiptap ul > li::before",
        "editor",
      ],
      [
        themeRules,
        ".sd-article :is(ul, ol)",
        ".sd-article ol",
        ".sd-article li > :is(ul, ol)",
        ".sd-article li",
        ".sd-article li > *",
        ".sd-article li::before",
        ".sd-article ol > li",
        ".sd-article ol > li::before",
        ".sd-article ul > li::before",
        "theme",
      ],
    ] as const) {
      expect(declaration(source, rootListSelector, "padding-left", label)).toBe(
        "0",
      );
      expect(
        normalizedCssValue(
          declaration(source, nestedListSelector, "padding-left", label),
        ),
      ).toBe("32px");
      expect(
        combinedDeclarations(source, rootListSelector, label).has("display"),
      ).toBe(false);
      expect(
        source.some((rule) => rule.selector === orderedRootListSelector),
      ).toBe(false);
      expect(source.some((rule) => rule.body.includes("subgrid"))).toBe(false);
      for (const [property, expected] of [
        ["display", "grid"],
        ["grid-template-columns", "max-content minmax(0, 1fr)"],
        ["column-gap", "var(--sd-list-marker-gap)"],
        ["align-items", "start"],
      ] as const) {
        expect(
          declaration(source, itemSelector, property, label),
          property,
        ).toBe(expected);
      }
      expect(declaration(source, contentSelector, "grid-column", label)).toBe(
        "2",
      );
      expect(declaration(source, contentSelector, "min-width", label)).toBe(
        "0",
      );
      expect(declaration(source, markerSelector, "grid-column", label)).toBe(
        "1",
      );
      expect(declaration(source, markerSelector, "grid-row", label)).toBe("1");
      expect(declaration(source, markerSelector, "text-align", label)).toBe(
        "left",
      );
      expect(declaration(source, markerSelector, "white-space", label)).toBe(
        "nowrap",
      );
      expect(
        declaration(source, orderedItemSelector, "counter-increment", label),
      ).toBe("list-item");
      const orderedMarker = combinedDeclarations(
        source,
        orderedMarkerSelector,
        label,
      );
      expect(orderedMarker.has("position")).toBe(false);
      expect(orderedMarker.has("right")).toBe(false);
      const bulletMarker = combinedDeclarations(source, bulletSelector, label);
      for (const property of ["position", "top", "right", "left"] as const) {
        expect(bulletMarker.has(property), property).toBe(false);
      }
      expect(bulletMarker.get("width")).toBe("var(--sd-list-marker-size)");
      expect(bulletMarker.get("height")).toBe("var(--sd-list-marker-size)");
      expect(bulletMarker.get("margin-top")).toBe(
        "calc((1.65em - var(--sd-list-marker-size)) / 2)",
      );
    }
  });
});

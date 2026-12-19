import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");
const fontPath = (name: string) => resolve(process.cwd(), "public/fonts", name);
const themeFontPath = (name: string) =>
  resolve(
    process.cwd(),
    "../backend/app/sphinx/theme/scriptorium/static/fonts",
    name,
  );

const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];

function block(selector: string): string {
  for (const [, rawSelector = "", body = ""] of rules) {
    if (rawSelector.replace(/\s+/g, " ").trim() === selector) return body;
  }
  throw new Error(`missing CSS block ${selector}`);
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
      "padding-left: 32px;",
    );
    expect(block(".tiptap li")).toContain("margin-bottom: 4px;");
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
});

import { useRef, useState } from "react";

import { Button, Field, Input, Modal } from "../components/ui";
import {
  DEFAULT_LINE_AT_LEAST_REM,
  DEFAULT_LINE_EXACT_REM,
  DEFAULT_LINE_MULTIPLE,
  DEFAULT_SPECIAL_INDENT_REM,
  formatValueText,
  type ParagraphFormatAttr,
  type ParagraphFormatValues,
} from "./paragraphFormat";
import type { SelectedParagraphBlock } from "./paragraphFormatExtension";

type SpecialKind = "none" | "first" | "hanging";
type SpecialValue = SpecialKind | "mixed";
type LineMode =
  | "theme"
  | "single"
  | "1.5"
  | "double"
  | "atLeast"
  | "exact"
  | "multiple"
  | "mixed";
type LineUnit = "none" | "rem" | "multiple";

interface TextFieldState {
  value: string;
  mixed: boolean;
}

interface FormState {
  beforeText: TextFieldState;
  afterText: TextFieldState;
  special: SpecialValue;
  by: TextFieldState;
  spaceBefore: TextFieldState;
  spaceAfter: TextFieldState;
  lineMode: LineMode;
  lineAt: TextFieldState;
  edited: Set<ParagraphFormatAttr>;
}

type ErrorField =
  "beforeText" | "afterText" | "by" | "spaceBefore" | "spaceAfter" | "lineAt";

type Summary<T> = { mixed: true } | { mixed: false; value: T };

interface BlockLineState {
  mode: LineMode;
  at: number | null;
}

function summarize<T>(values: T[], empty: T): Summary<T> {
  if (values.length === 0) return { mixed: false, value: empty };
  const first = values[0] as T;
  for (const value of values) {
    if (!Object.is(value, first)) return { mixed: true };
  }
  return { mixed: false, value: first };
}

function readNumericAttr(
  node: SelectedParagraphBlock["node"],
  attr: ParagraphFormatAttr,
): number | null {
  const raw = node.attrs[attr];
  return typeof raw === "number" && Number.isFinite(raw) ? raw : null;
}

function lineModeUnit(mode: LineMode): LineUnit {
  if (mode === "multiple") return "multiple";
  if (mode === "atLeast" || mode === "exact") return "rem";
  return "none";
}

function impliedLineAt(mode: LineMode): string {
  if (mode === "single") return "1";
  if (mode === "1.5") return "1.5";
  if (mode === "double") return "2";
  return "";
}

function defaultLineAt(mode: "atLeast" | "exact" | "multiple"): string {
  if (mode === "multiple") return formatValueText(DEFAULT_LINE_MULTIPLE);
  return formatValueText(
    mode === "atLeast" ? DEFAULT_LINE_AT_LEAST_REM : DEFAULT_LINE_EXACT_REM,
  );
}

function readBlockLineState(
  node: SelectedParagraphBlock["node"],
): BlockLineState {
  const present: Array<{
    attr: "lineHeight" | "lineHeightAtLeast" | "lineHeightExact";
    value: number;
  }> = [];
  for (const attr of [
    "lineHeight",
    "lineHeightAtLeast",
    "lineHeightExact",
  ] as const) {
    const value = readNumericAttr(node, attr);
    if (value !== null) present.push({ attr, value });
  }
  if (present.length > 1) return { mode: "mixed", at: null };
  const only = present[0];
  if (!only) return { mode: "theme", at: null };
  if (only.attr === "lineHeight") {
    if (only.value === 1) return { mode: "single", at: null };
    if (only.value === 1.5) return { mode: "1.5", at: null };
    if (only.value === 2) return { mode: "double", at: null };
    return { mode: "multiple", at: only.value };
  }
  return {
    mode: only.attr === "lineHeightAtLeast" ? "atLeast" : "exact",
    at: only.value,
  };
}

function buildInitialForm(blocks: SelectedParagraphBlock[]): FormState {
  const beforeValues = blocks.map(
    ({ node }) => readNumericAttr(node, "indentStart") ?? 0,
  );
  const afterValues = blocks.map(
    ({ node }) => readNumericAttr(node, "indentEnd") ?? 0,
  );
  const before = summarize(beforeValues, 0);
  const after = summarize(afterValues, 0);

  const textIndentValues = blocks.map(({ node }) => {
    const value = readNumericAttr(node, "textIndent");
    return value === 0 ? null : value;
  });
  const specialKinds = textIndentValues.map<SpecialKind>((value) =>
    value === null ? "none" : value > 0 ? "first" : "hanging",
  );
  const specialSummary = summarize<SpecialKind>(specialKinds, "none");
  let special: SpecialValue;
  let by: TextFieldState;
  if (specialSummary.mixed) {
    special = "mixed";
    by = { value: "", mixed: true };
  } else if (specialSummary.value === "none") {
    special = "none";
    by = { value: "", mixed: false };
  } else {
    special = specialSummary.value;
    const magnitudes = textIndentValues.map((value) =>
      value === null ? null : Math.abs(value),
    );
    const magnitude = summarize<number | null>(magnitudes, null);
    by = magnitude.mixed
      ? { value: "", mixed: true }
      : magnitude.value === null
        ? { value: "", mixed: false }
        : { value: formatValueText(magnitude.value), mixed: false };
  }

  const readSpace = (attr: "spaceBefore" | "spaceAfter"): TextFieldState => {
    const summary = summarize<number | null>(
      blocks.map(({ node }) => readNumericAttr(node, attr)),
      null,
    );
    if (summary.mixed) return { value: "", mixed: true };
    if (summary.value === null) return { value: "", mixed: false };
    return { value: formatValueText(summary.value), mixed: false };
  };

  const blockLines = blocks.map(({ node }) => readBlockLineState(node));
  let lineMode: LineMode;
  let lineAt: TextFieldState;
  const firstLine = blockLines[0];
  if (!firstLine) {
    lineMode = "theme";
    lineAt = { value: "", mixed: false };
  } else if (
    firstLine.mode === "mixed" ||
    blockLines.some((line) => line.mode !== firstLine.mode)
  ) {
    lineMode = "mixed";
    lineAt = { value: "", mixed: true };
  } else {
    lineMode = firstLine.mode;
    if (
      lineMode === "multiple" ||
      lineMode === "atLeast" ||
      lineMode === "exact"
    ) {
      const atSummary = summarize<number | null>(
        blockLines.map((line) => line.at),
        null,
      );
      if (atSummary.mixed) {
        lineAt = { value: "", mixed: true };
      } else if (atSummary.value === null) {
        lineAt = {
          value: defaultLineAt(lineMode),
          mixed: false,
        };
      } else {
        lineAt = { value: formatValueText(atSummary.value), mixed: false };
      }
    } else {
      lineAt = { value: impliedLineAt(lineMode), mixed: false };
    }
  }

  return {
    beforeText: before.mixed
      ? { value: "", mixed: true }
      : { value: formatValueText(before.value), mixed: false },
    afterText: after.mixed
      ? { value: "", mixed: true }
      : { value: formatValueText(after.value), mixed: false },
    special,
    by,
    spaceBefore: readSpace("spaceBefore"),
    spaceAfter: readSpace("spaceAfter"),
    lineMode,
    lineAt,
    edited: new Set(),
  };
}

const DECIMAL_RE = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
const INDENT_MESSAGE = "Enter a value from 0 to 6 rem in 0.25 rem steps.";
const BY_MESSAGE = "Enter a value from 0.25 to 4 rem in 0.25 rem steps.";
const SPACE_MESSAGE = "Enter a value from 0 to 4 rem in 0.25 rem steps.";
const LINE_MESSAGE = "Enter a value from 1 to 3 in 0.05 steps.";
const LINE_AT_MESSAGE = "Enter a value from 0.25 to 4 rem in 0.25 rem steps.";

type ParsedGrid = { value: number } | { error: string };

function parseGrid(
  raw: string,
  min: number,
  max: number,
  step: number,
  message: string,
): ParsedGrid {
  const text = raw.trim();
  if (!DECIMAL_RE.test(text)) return { error: message };
  const number = Number(text);
  if (!Number.isFinite(number)) return { error: message };
  if (number < min - 1e-9 || number > max + 1e-9) return { error: message };
  const units = number / step;
  if (Math.abs(units - Math.round(units)) > 1e-9) return { error: message };
  const value = Number((Math.round(units) * step).toFixed(4));
  return { value: value === 0 ? 0 : value };
}

function parseOptionalSpace(raw: string): ParsedGrid | { value: null } {
  if (raw.trim() === "") return { value: null };
  return parseGrid(raw, 0, 4, 0.25, SPACE_MESSAGE);
}

function validateForm(form: FormState): {
  errors: Partial<Record<ErrorField, string>>;
  updates: ParagraphFormatValues;
} {
  const errors: Partial<Record<ErrorField, string>> = {};
  const updates: ParagraphFormatValues = {};

  if (form.edited.has("indentStart")) {
    const parsed = parseGrid(form.beforeText.value, 0, 6, 0.25, INDENT_MESSAGE);
    if ("error" in parsed) errors.beforeText = parsed.error;
    else updates.indentStart = parsed.value === 0 ? null : parsed.value;
  }
  if (form.edited.has("indentEnd")) {
    const parsed = parseGrid(form.afterText.value, 0, 6, 0.25, INDENT_MESSAGE);
    if ("error" in parsed) errors.afterText = parsed.error;
    else updates.indentEnd = parsed.value === 0 ? null : parsed.value;
  }
  if (form.edited.has("textIndent")) {
    if (form.special === "none") {
      updates.textIndent = null;
    } else if (form.special === "first" || form.special === "hanging") {
      const parsed = parseGrid(form.by.value, 0.25, 4, 0.25, BY_MESSAGE);
      if ("error" in parsed) errors.by = parsed.error;
      else {
        updates.textIndent =
          form.special === "first" ? parsed.value : -parsed.value;
      }
    }
  }
  if (form.edited.has("spaceBefore")) {
    const parsed = parseOptionalSpace(form.spaceBefore.value);
    if ("error" in parsed) errors.spaceBefore = parsed.error;
    else updates.spaceBefore = parsed.value;
  }
  if (form.edited.has("spaceAfter")) {
    const parsed = parseOptionalSpace(form.spaceAfter.value);
    if ("error" in parsed) errors.spaceAfter = parsed.error;
    else updates.spaceAfter = parsed.value;
  }
  if (
    form.edited.has("lineHeight") ||
    form.edited.has("lineHeightAtLeast") ||
    form.edited.has("lineHeightExact")
  ) {
    const clearLineSpacing = () => {
      updates.lineHeight = null;
      updates.lineHeightAtLeast = null;
      updates.lineHeightExact = null;
    };
    if (form.lineMode === "theme") {
      clearLineSpacing();
    } else if (form.lineMode === "single") {
      clearLineSpacing();
      updates.lineHeight = 1;
    } else if (form.lineMode === "1.5") {
      clearLineSpacing();
      updates.lineHeight = 1.5;
    } else if (form.lineMode === "double") {
      clearLineSpacing();
      updates.lineHeight = 2;
    } else if (form.lineMode === "multiple") {
      const parsed = parseGrid(form.lineAt.value, 1, 3, 0.05, LINE_MESSAGE);
      if ("error" in parsed) errors.lineAt = parsed.error;
      else {
        clearLineSpacing();
        updates.lineHeight = parsed.value;
      }
    } else if (form.lineMode === "atLeast") {
      const parsed = parseGrid(
        form.lineAt.value,
        0.25,
        4,
        0.25,
        LINE_AT_MESSAGE,
      );
      if ("error" in parsed) errors.lineAt = parsed.error;
      else {
        clearLineSpacing();
        updates.lineHeightAtLeast = parsed.value;
      }
    } else if (form.lineMode === "exact") {
      const parsed = parseGrid(
        form.lineAt.value,
        0.25,
        4,
        0.25,
        LINE_AT_MESSAGE,
      );
      if ("error" in parsed) errors.lineAt = parsed.error;
      else {
        clearLineSpacing();
        updates.lineHeightExact = parsed.value;
      }
    }
  }
  return { errors, updates };
}

function addEdit(
  edited: Set<ParagraphFormatAttr>,
  attr: ParagraphFormatAttr,
): Set<ParagraphFormatAttr> {
  if (edited.has(attr)) return edited;
  const next = new Set(edited);
  next.add(attr);
  return next;
}

function addLineSpacingEdit(
  edited: Set<ParagraphFormatAttr>,
): Set<ParagraphFormatAttr> {
  if (
    edited.has("lineHeight") &&
    edited.has("lineHeightAtLeast") &&
    edited.has("lineHeightExact")
  ) {
    return edited;
  }
  const next = new Set(edited);
  next.add("lineHeight");
  next.add("lineHeightAtLeast");
  next.add("lineHeightExact");
  return next;
}

export interface ParagraphFormatDialogProps {
  open: boolean;
  initialBlocks: SelectedParagraphBlock[];
  onApply: (attrs: ParagraphFormatValues) => void;
  onCancel: () => void;
  onRestoreFocus: () => void;
}

export function ParagraphFormatDialog({
  open,
  initialBlocks,
  onApply,
  onCancel,
  onRestoreFocus,
}: ParagraphFormatDialogProps) {
  const beforeTextRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<FormState>(() =>
    buildInitialForm(initialBlocks),
  );
  const { errors, updates } = validateForm(form);
  const hasErrors = Object.keys(errors).length > 0;
  const lineAtEnabled =
    form.lineMode === "atLeast" ||
    form.lineMode === "exact" ||
    form.lineMode === "multiple";
  const lineAtPlaceholder = form.lineAt.mixed
    ? "Mixed"
    : form.lineMode === "multiple"
      ? formatValueText(DEFAULT_LINE_MULTIPLE)
      : form.lineMode === "atLeast"
        ? formatValueText(DEFAULT_LINE_AT_LEAST_REM)
        : form.lineMode === "exact"
          ? formatValueText(DEFAULT_LINE_EXACT_REM)
          : undefined;

  const handleCancel = () => {
    onCancel();
  };

  const handleReset = () => {
    setForm({
      beforeText: { value: "0", mixed: false },
      afterText: { value: "0", mixed: false },
      special: "none",
      by: { value: "", mixed: false },
      spaceBefore: { value: "", mixed: false },
      spaceAfter: { value: "", mixed: false },
      lineMode: "theme",
      lineAt: { value: "", mixed: false },
      edited: new Set([
        "indentStart",
        "indentEnd",
        "textIndent",
        "spaceBefore",
        "spaceAfter",
        "lineHeight",
        "lineHeightAtLeast",
        "lineHeightExact",
      ]),
    });
  };

  const handleApply = () => {
    if (hasErrors) return;
    onApply(updates);
  };

  const setText = (
    field: "beforeText" | "afterText" | "spaceBefore" | "spaceAfter",
    attr: ParagraphFormatAttr,
    value: string,
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: { value, mixed: false },
      edited: addEdit(previous.edited, attr),
    }));
  };

  const handleSpecialChange = (value: SpecialKind) => {
    setForm((previous) => {
      const edited = addEdit(previous.edited, "textIndent");
      if (value === "none") {
        return {
          ...previous,
          special: "none",
          by: { value: "", mixed: false },
          edited,
        };
      }
      const defaultBy = formatValueText(DEFAULT_SPECIAL_INDENT_REM);
      const byValue =
        previous.by.mixed || previous.by.value.trim() === ""
          ? defaultBy
          : previous.by.value;
      return {
        ...previous,
        special: value,
        by: { value: byValue, mixed: false },
        edited,
      };
    });
  };

  const handleByChange = (value: string) => {
    setForm((previous) => ({
      ...previous,
      by: { value, mixed: false },
      edited: addEdit(previous.edited, "textIndent"),
    }));
  };

  const handleLineModeChange = (raw: string) => {
    const mode = raw as LineMode;
    if (mode === "mixed") return;
    setForm((previous) => {
      const nextUnit = lineModeUnit(mode);
      const previousUnit = lineModeUnit(previous.lineMode);
      const numericMode =
        mode === "atLeast" || mode === "exact" || mode === "multiple"
          ? mode
          : null;
      let lineAtValue = impliedLineAt(mode);
      if (numericMode !== null) {
        const preserve =
          nextUnit === previousUnit &&
          !previous.lineAt.mixed &&
          previous.lineAt.value.trim() !== "";
        lineAtValue = preserve
          ? previous.lineAt.value
          : defaultLineAt(numericMode);
      }
      return {
        ...previous,
        lineMode: mode,
        lineAt: { value: lineAtValue, mixed: false },
        edited: addLineSpacingEdit(previous.edited),
      };
    });
  };

  const handleLineAtChange = (value: string) => {
    setForm((previous) => ({
      ...previous,
      lineAt: { value, mixed: false },
      edited: addLineSpacingEdit(previous.edited),
    }));
  };

  const errorNode = (field: ErrorField) => {
    const message = errors[field];
    return message ? (
      <span className="field-error" role="alert">
        {message}
      </span>
    ) : null;
  };

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (!next) handleCancel();
      }}
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        beforeTextRef.current?.focus();
      }}
      onCloseAutoFocus={(event) => {
        event.preventDefault();
        onRestoreFocus();
      }}
      title="Paragraph formatting"
    >
      <section
        className="paragraph-dialog-section"
        aria-labelledby="paragraph-indentation-title"
      >
        <h3
          className="paragraph-dialog-section-title"
          id="paragraph-indentation-title"
        >
          Indentation
        </h3>
        <div className="paragraph-dialog-grid">
          <Field label="Before text">
            <Input
              ref={beforeTextRef}
              value={form.beforeText.mixed ? "" : form.beforeText.value}
              placeholder={form.beforeText.mixed ? "Mixed" : "0"}
              aria-invalid={Boolean(errors.beforeText)}
              onChange={(event) =>
                setText("beforeText", "indentStart", event.target.value)
              }
            />
            {errorNode("beforeText")}
          </Field>
          <Field label="After text">
            <Input
              value={form.afterText.mixed ? "" : form.afterText.value}
              placeholder={form.afterText.mixed ? "Mixed" : "0"}
              aria-invalid={Boolean(errors.afterText)}
              onChange={(event) =>
                setText("afterText", "indentEnd", event.target.value)
              }
            />
            {errorNode("afterText")}
          </Field>
          <Field label="Special">
            <select
              className="input"
              value={form.special}
              onChange={(event) =>
                handleSpecialChange(event.target.value as SpecialKind)
              }
            >
              {form.special === "mixed" ? (
                <option value="mixed">Mixed</option>
              ) : null}
              <option value="none">None</option>
              <option value="first">First line</option>
              <option value="hanging">Hanging</option>
            </select>
          </Field>
          <Field label="By">
            <Input
              value={form.by.mixed ? "" : form.by.value}
              placeholder={form.by.mixed ? "Mixed" : ""}
              disabled={form.special === "none" || form.special === "mixed"}
              aria-invalid={Boolean(errors.by)}
              onChange={(event) => handleByChange(event.target.value)}
            />
            {errorNode("by")}
          </Field>
        </div>
      </section>

      <section
        className="paragraph-dialog-section"
        aria-labelledby="paragraph-spacing-title"
      >
        <h3
          className="paragraph-dialog-section-title"
          id="paragraph-spacing-title"
        >
          Spacing
        </h3>
        <div className="paragraph-dialog-grid">
          <Field label="Before">
            <Input
              value={form.spaceBefore.mixed ? "" : form.spaceBefore.value}
              placeholder={form.spaceBefore.mixed ? "Mixed" : "Theme default"}
              aria-invalid={Boolean(errors.spaceBefore)}
              onChange={(event) =>
                setText("spaceBefore", "spaceBefore", event.target.value)
              }
            />
            {errorNode("spaceBefore")}
          </Field>
          <Field label="After">
            <Input
              value={form.spaceAfter.mixed ? "" : form.spaceAfter.value}
              placeholder={form.spaceAfter.mixed ? "Mixed" : "Theme default"}
              aria-invalid={Boolean(errors.spaceAfter)}
              onChange={(event) =>
                setText("spaceAfter", "spaceAfter", event.target.value)
              }
            />
            {errorNode("spaceAfter")}
          </Field>
          <Field label="Line spacing">
            <select
              className="input"
              value={form.lineMode}
              onChange={(event) => handleLineModeChange(event.target.value)}
            >
              {form.lineMode === "mixed" ? (
                <option value="mixed">Mixed</option>
              ) : null}
              <option value="theme">Theme default</option>
              <option value="single">Single</option>
              <option value="1.5">1.5 lines</option>
              <option value="double">Double</option>
              <option value="atLeast">At least</option>
              <option value="exact">Exactly</option>
              <option value="multiple">Multiple</option>
            </select>
          </Field>
          <Field label="At">
            <Input
              value={form.lineAt.mixed ? "" : form.lineAt.value}
              placeholder={lineAtPlaceholder}
              disabled={!lineAtEnabled}
              aria-invalid={Boolean(errors.lineAt)}
              onChange={(event) => handleLineAtChange(event.target.value)}
            />
            {errorNode("lineAt")}
          </Field>
        </div>
      </section>

      <div className="dialog-actions">
        <Button variant="ghost" className="dialog-reset" onClick={handleReset}>
          Reset
        </Button>
        <Button onClick={handleCancel}>Cancel</Button>
        <Button variant="primary" disabled={hasErrors} onClick={handleApply}>
          OK
        </Button>
      </div>
    </Modal>
  );
}

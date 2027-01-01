# Craft ethos — No shortcuts, native by design

Last updated: 2027-01-01 / Ref: native tables program (0057)

## The owner's words

> You see, we, as in Scriptorium, we are trying to achieve the most unique
> features, the most niche kind of usability, accessibility, feature
> enriched stuff here. So achieving anything that actually closes the gap
> and bridges one thing to another, especially in case of usability,
> accessibility, feature enrichment, will be a great achievement to us.
> And speaking of achievements, we don't want any shortcuts. We want to
> achieve that perfectly and natively, efficiently and robustly.

## A compass beside the vision

`docs/vision.md` says what Scriptorium is for: a native Microsoft Word-like
authoring experience with Sphinx as the engine, where every editorial
control survives the full journey into genuine, portable Sphinx source and
published output.

This page records something adjacent to that vision — not a Standing Rule,
not a numbered principle, and not a gate. It does not grant approvals,
create a new obligation, or override owner decision authority (Rule 4). It
is the disposition we return to when we ask what kind of work is worthy of
Scriptorium, what "finished" means, and which option feels like us. It is
meant to be kept close, followed, and maintained as our shared taste
sharpens.

## The achievements we are after

We are not here to assemble a feature checklist copied from what other
editors already do. We are here for the most unique capabilities and the
most niche, precisely useful kinds of usability, accessibility, and
feature enrichment — the things that make a difficult or overlooked
authoring moment suddenly feel natural, capable, and complete.

The achievements we value most are bridges. When something that was closed
becomes a bridge — author intention and real Sphinx source, a familiar
Word-like gesture and native document semantics, visual editing and
keyboard or screen-reader operation, the editor and the published page,
reStructuredText and MyST through one canonical document, a local authoring
choice and a durable static artifact — that is a Scriptorium achievement.
The feature matters because it closes a real gap between two things that
should have been connected all along.

That is why a small, deep capability can matter more to us than a long list
of obvious ones. The niche need met properly is not a niche to us; it is the
point.

## Word is the floor, not the ceiling

The owner has also named the product taste beside the vision: Scriptorium
is inspired by Microsoft Word, but it is our own editorial platform. We
should match the familiar Word-like experience people rely on, then
enhance it, expand it, and add our own improvisations so that we close
gaps where Word could not. **Word is the floor, not the ceiling.** The
full principle and its application to the native table program are
recorded in `docs/vision.md` and decision 0057. Like the vision, it does
not bypass the translation contract, owner decision authority, or the
"no shortcuts" standard: an improvisation is only ours when it is native,
accessible, portable, and honest about its limits.

## No shortcuts

A shortcut is anything that gets the picture right while losing the truth.
We do not want the appearance of a capability at the cost of its substance.
In practice, the shortcuts we reject look like:

- Painting a style or control onto the editor while export silently drops,
  flattens, or normalizes what the author chose.
- Reaching for raw HTML, inline styling, or an opaque overlay instead of
  carrying the choice natively through the canonical document, source,
  and Sphinx build.
- Treating a warning, a skipped check, or a quiet heuristics fallback as
  good enough when the root cause can be fixed.
- Presenting an approximation as exact, or quietly narrowing a feature
  after the visible demo works.
- Adding a dependency or wrapper where a small, clean native bridge or
  first-party layer would do better — or hand-rolling something the stack
  already provides properly.
- Shipping the visible interaction without the keyboard path, accessible
  semantics, round-trip fidelity, published parity, edge-case handling,
  documentation, and regression coverage that make it real.

No shortcuts does not mean gold-plating, refusing useful scope, or building
everything at once. Scope is still chosen by the owner, in its own time.
It means that whatever we do choose to build, we carry it through instead
of stopping at the convincing demo.

## The four standards

- **Perfectly.** End to end and without hidden seams. The visible result,
  the stored document, the source representation, the build, and the
  published output all tell the same story. Edge cases are part of the
  design, not surprises for later.
- **Natively.** Use the real primitives of each layer: canonical TipTap
  JSON, valid RST and MyST, native Sphinx structures, first-party theme CSS,
  browser localStorage, standards-based accessibility, and warnings-as-
  errors. When a genuine bridge is missing, build the smallest trustworthy
  bridge rather than a cosmetic bypass.
- **Efficiently.** Lean on the stack where it is strong and remove
  accidental complexity. The cleanest complete design is better than an
  impressive pile of machinery. Efficiency is part of the standard, not a
  concession to it.
- **Robustly.** The work survives selection edge cases, nesting, import
  and export, invalid input, reloads, narrow layouts, keyboard navigation,
  assistive technology, and regressions in approved behavior. It fails
  loudly where it must, degrades only where explicitly approved, and has
  the tests and documentation to prove it.

## Questions we carry

These are not a process gate; they are how the ethos sounds while we work.

- Does this close a real gap or build a real bridge, or only add surface?
- Does it survive the whole chain without loss?
- Is it native to each layer it touches, or a shortcut wearing a costume?
- Can it be used well with a keyboard and understood with a screen reader?
- Is this the simplest complete design that deserves to exist here?
- If a limit or trade-off is unavoidable, are we naming it honestly and
  bringing it to the owner rather than hiding it?

## Where we have felt it

The work that feels most like Scriptorium is the work where a Word-like
choice and a Sphinx-native truth became one thing: callouts that are real
Sphinx admonitions all the way through RST/MyST and the theme; alignment
and paragraph formatting that travel as validated canonical attributes and
native `rst-class` semantics instead of inline CSS; live code highlighting
whose editor view shares the published Pygments identity while the
artifact stays fully static. Those are not merely features shipped. They
are gaps closed natively, and they set the bar we want to keep reaching.

Scriptorium will be most itself when the work feels inevitable in
hindsight: not because it was easy or because someone else had already
done it that way, but because the bridge was real, the mechanism was
native, the edges held, and the experience feels like one coherent product
rather than a stack of compromises. That is the standard we keep walking
toward.

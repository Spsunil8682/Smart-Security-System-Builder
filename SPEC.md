# Bundle Builder — Assignment Spec

Rebuild the Figma design as a working React prototype: a multi-step bundle
builder with a live review panel beside it.

**Figma:** https://www.figma.com/design/JYf61etQVqeseX7oY5alGz/Frontend-Test-Figma?node-id=68-8088

## What we're building

A two-column experience.

### Left — the builder

A vertical 4-step accordion:

1. **Choose your cameras** — expanded by default
2. **Choose your plan**
3. **Choose your sensors**
4. **Add extra protection**

Each step header shows a "STEP X OF 4" eyebrow, an icon, the step title, and a
state indicator on the right: the open step shows an "*N* selected" count with
an up-chevron; collapsed steps show a down-chevron. The expanded step ends with
a **Next: …** button that advances to the following step.

**Product cards** may include: an optional discount badge (e.g. "Save 22%"),
the product image, title, short description, a "Learn More" link, a
color/variant selector, a quantity stepper, and pricing (struck-through
compare-at price plus the active price). A card with quantity greater than zero
renders in its **selected state** (highlighted border).

Not every product has every element — some have no badge, some have no
variants. Reproduce what the design shows per product.

### Right — the review panel ("Your security system")

A summary reflecting the configured system. Selected items grouped under
category subheadings: **Cameras, Sensors, Accessories, Plan**. Each line has a
thumbnail, name, its own quantity stepper, and pricing.

Below the line items: a shipping row, a satisfaction-guarantee badge, a
financing line, the **total** (with the pre-discount price struck through), a
savings callout, a **Checkout** button, and a **Save my system for later** link.

Checkout has nowhere to go — a placeholder or simple confirmation is fine.

## Requirements

### Fidelity (desktop)

Match the design precisely: layout, spacing, typography, color, corner radii,
and element states (selected/unselected cards, active/inactive color chips,
disabled steppers).

### Responsiveness

Desktop must match the Figma. Smaller viewports must be responsive — the layout
stays usable and visually coherent all the way down to a phone.

### Interactions that must work

- **Variant selection** — see below.
- **Quantity steppers** — on both product cards and review-panel lines, kept in
  sync (changing one updates the other and the rest of the UI).
- **Accordion** — steps expand and collapse; Step 1 open on load.
- **"N selected" counter** — the number of distinct products currently chosen
  in that step.
- **Live review panel** — updates as selections change; total recalculates as
  quantities change.

### Data

Data-driven from a JSON source we define. Render from data — no hardcoded
per-product markup. Seed initial state so the app loads looking exactly like
the design, including the review panel's pre-populated sensors, accessory, and
plan (which have no add-control in this view). Serving the JSON from a small
backend is a **bonus, not a requirement**.

## The variant selector

For products with variant options, show a row of selectable color chips, each
with a small swatch/thumbnail and a label matching the design.

- **Each variant has its own quantity.** Red and blue of the same product are
  tracked separately, with separate counts.
- **The card's stepper is bound to whichever variant is currently selected.**
  Selecting a color makes it active; the stepper shows and edits *that*
  variant's count. Add 2 Red, then select Blue → the stepper reads **0**, while
  the 2 Red are untouched.
- **The review panel reflects every variant with a count above zero as its own
  line.** Switching the card to Blue does **not** remove Red from the summary —
  Red (×2) still shows.
- **Selected-chip styling is explicitly deprioritized** — focus on the
  selection-and-quantity behavior flowing through to the review panel.
- Products with no color options (e.g. the doorbell) have no selector; the
  single stepper controls that product.

## Persistence — "Save my system for later"

The link must actually save the configuration. Build a system, click it, come
back later (page reload or return visit) → restored exactly as left.
Client-side persistence (localStorage). Structure of the stored payload is our
call.

## Deliverable

A public GitHub repo containing:

- The React source code.
- The JSON data (and a backend, if we do the bonus).
- Clear run instructions in the README (install + start). Must build and run
  from a clean clone.
- A short README noting decisions, tradeoffs, and anything unfinished.

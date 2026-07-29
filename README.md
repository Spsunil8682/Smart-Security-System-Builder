# Security System Bundle Builder

A multi-step bundle builder with a live review panel, built from the Figma design as a
production-shaped React prototype.

**▶ Live demo: <https://smart-security-system-builder-dp16.vercel.app/>**

![Desktop](docs/screenshots/desktop.png)

<p align="center">
  <img src="docs/screenshots/mobile.png" width="320" alt="Mobile layout" />
</p>

---

## Quick start

Requires **Node 20.19+ or 22.12+** (Vite 7). Developed on Node 24.

```bash
npm install
npm run dev          # http://localhost:5173
```

That's everything — the catalog is served as a static JSON asset, so no backend is needed.

### Other scripts

| Script                | What it does                                                       |
| --------------------- | ------------------------------------------------------------------ |
| `npm run dev`         | Vite dev server with HMR                                           |
| `npm run build`       | Typecheck (`tsc -b`) then production build to `dist/`              |
| `npm run preview`     | Serve the production build locally                                 |
| `npm test`            | Run the state/pricing test suite (21 tests)                        |
| `npm run typecheck`   | Types only                                                         |
| `npm run api`         | **Bonus:** Express catalog API on `:8787`                           |
| `npm run dev:api`     | **Bonus:** API + Vite together, app reads the catalog over HTTP    |

### The backend bonus

`npm run dev:api` starts `server/index.js` and points the app at `GET /api/catalog` via
`.env.api` + a Vite proxy. It serves the same `public/data/catalog.json`, reading it fresh
per request so you can edit the JSON without restarting. The app's data layer is a single
`fetch` behind `VITE_CATALOG_URL`, so static file and API are interchangeable.

After `npm run build`, `npm run api` also serves `dist/`, giving a single-origin deployment.

### Deployment

The live demo is a static Vercel deployment of `npm run build` — no backend, because the catalog
is a static asset. It's served from the domain root, so the root-absolute asset URLs
(`/assets/…`, `/data/catalog.json`) resolve as-is; deploying under a sub-path would need Vite's
`base` set and those URLs prefixed with `import.meta.env.BASE_URL`.

---

## How it works

### One source of truth

Everything the shopper chooses lives in one reducer (`src/state/bundleReducer.ts`), keyed by
**line** — a product/variant pair:

```
quantities:     { "cam-v4::white": 1, "cam-v4::black": 2, "microsd-card::256gb": 2 }
activeVariants: { "cam-v4": "black" }     // which variant each card's stepper is bound to
openStepId:     "cameras"
```

The review panel derives from that state via pure selectors (`src/state/selectors.ts`) and
owns no selection data of its own. That's why the card stepper and the review-row stepper are
always in sync — they dispatch the same action; there is no second copy to reconcile.

Stepper buttons dispatch a **relative** `increment` (±1), not an absolute value. Two clicks
landing in one React batch would both read the same stale quantity and collapse into a single
increment; a delta can't. (This was a real bug caught while driving the built app in a browser.)

### Variants

- Each variant carries its own quantity, so Red and Blue are counted separately.
- The card's stepper is bound to the **active** variant only. Add 2 Black, switch the chip to
  White → the stepper reads White's count; the 2 Black are untouched.
- Every variant above zero is its own review row. Switching the card's chip never removes a
  row from the summary.
- Variants may override price (`microsd-card`'s 32/128/256GB). A cheaper capacity deliberately
  does **not** inherit the product-level compare-at price, so it can't look fake-discounted.
- The chip row is a real ARIA radio group: one tab stop, arrow keys move between options.

### Money

All prices are **integer cents** end to end; formatting happens only at render. No float drift,
and every subtotal is exact. Review rows show `quantity × unit`; the totals are
`Σ price` and `Σ (compareAtPrice ?? price)`.

### Persistence

**Save my system for later** writes to `localStorage` under
`security-bundle-builder/saved-system`:

```json
{ "schemaVersion": 1, "catalogVersion": 1, "savedAt": "…", "state": { … } }
```

It stores *choices only* — never prices or copy — so a catalog price change is picked up on the
next visit rather than resurrecting a stale total. On load, a saved payload beats the seed and
the shopper gets a "Welcome back" toast.

Everything read back is re-validated against the current catalog (`sanitizeState`): unknown
products and variants are dropped, quantities clamped, required items pinned to their fixed
quantity, an old `schemaVersion` discarded, and corrupt JSON or blocked storage degrades to
"nothing saved" instead of throwing.

Quantity changes are **not** auto-saved — saving is the explicit contract the design's link
implies.

### Data

`public/data/catalog.json` drives everything: steps, products, variants, media boxes, copy
strings, category order, shipping, financing and the seeded initial state. No product markup is
hardcoded — adding a camera means adding an object to that file. Types are in
`src/data/types.ts`.

---

## Fidelity notes

Colours, radii, type sizes, letter-spacings and paddings were read out of the Figma file
(via the Figma MCP) and live as tokens in `src/styles/tokens.css`; no component hardcodes a
colour or size. Product images, colour swatches and step icons were exported from the same file
into `public/assets/`.

The desktop target is the two-column frame (`68:9663`): a 768px builder column and a 399px
review panel with a 29px gutter, centred at 1440px. The other two frames (the 1213px-wide
variant and the 390px mobile frame) informed the responsive scale.

Cards sit in a 2-up grid. When a step has an odd number of them, the leftover card is centred on
its last row as the design shows, expressed as a rule (`:last-child:nth-child(odd)`) rather than
targeting a specific card — and scoped by container query to the width band where two columns are
actually laid out, so it can't misfire at one or three columns.

**Responsive behaviour:** two fixed columns at ≥1246px → fluid two columns → single column with
the review panel underneath at ≤1023px (as in the mobile frame), where the "Let's get started!"
heading appears. Every stacked width is full-bleed: the page drops its side gutter and the panels
square their corners so they run edge to edge, matching the 390px frame — their own inner padding
(15/20px) keeps text off the screen edge. Cards drop to one per row when the column gets narrow,
and card internals restack via container queries. Verified at 390 / 600 / 768 / 1023 / 1024 /
1440px with no horizontal overflow at any width.

**Accessibility:** the accordion uses the heading-wrapped-button ARIA pattern with
`aria-expanded`/`aria-controls`; steppers have per-item accessible names ("Add one Wyze Cam v4,
White"); variant chips are a radio group; the totals block has a polite live region; there's one
`<h1>` at every breakpoint; focus rings are consistent; `prefers-reduced-motion` is respected.

---

## Deliberate deviations from the mockup

Called out because they're choices, not oversights.

1. **Cam Pan v3's price is inconsistent in the Figma.** Its card reads `$39.98 → $34.98`, but its
   review row (qty 2) reads `$57.98 → $47.98` — which implies a $23.99 unit price. Every other row
   is exactly `unit × qty`. I treated the **card price as the source of truth** and compute
   honestly, so that row reads `$79.96 → $69.96` and the seeded total is **$209.87** rather than
   the mockup's `$187.89`. Everything else reconciles to the cent, and the savings callout still
   lands on the mockup's **$50.92** exactly. Making the mockup's total appear would have meant
   showing a wrong price on the card or breaking `total = Σ line totals`.
2. **Financing.** The mockup's `as low as $19.19/mo` isn't derivable from any figure shown
   ($187.89 / 12 = $15.66). I compute `total ÷ 12` (configurable via `financing.months`), so it
   reads `$17.49/mo` at seed.
3. **Font.** Gilroy is a licensed font that can't ship in a public repo; **Figtree** is used as
   the closest free geometric-sans substitute. Swapping `--font-sans` restores Gilroy if licensed.
4. **Steps 2–4 card content is authored.** The Figma only specifies step 1 expanded — the other
   three are collapsed in all three frames, so no design exists for their cards. I authored them
   to match the review panel's seeded items (plan, Sense Hub, motion sensor, microSD) using the
   same card system, and only included products the Figma file actually provides assets for.
5. **The plan step uses single-select.** A quantity stepper makes no sense for a subscription, so
   plan cards show a `Select plan` / `Selected` control; choosing one clears the others, and the
   review's plan row has no stepper (matching the design).
6. **Product shots are trimmed, then `object-fit: contain`.** Figma fills its media boxes with a
   non-uniform stretch, which distorts. `cover` would fill them without distortion but crops —
   and the exported assets are framed inconsistently (cam-v4's content spans 99% of its source
   width, so any horizontal crop cuts the camera; the microSD card is 72% empty padding). So the
   transparent padding was trimmed out of the source PNGs — on alpha only, which can never
   discard a visible pixel — and `contain` then fills each box on its constrained axis with the
   whole product always visible.
7. **Review variant labels** appear under a row's name only once a product contributes more than
   one row (capacity variants always show, as `(256GB)` does in the design). At the seeded state
   this renders exactly like the mockup, and it stays unambiguous once you add a second colour.
8. **Shipping is excluded from the totals maths** — it's free with the bundle, and counting its
   $5.99 compare-at price would inflate "savings". This is what makes the mockup's own numbers
   reconcile.
9. **The 30-day-returns copy** only exists in the wider Figma frame, where the panel has room;
   in the 399px panel it's the badge's alt text.
10. **The accordion animates open but not closed** (the body unmounts on collapse). A two-way
    height transition wasn't worth keeping four steps' worth of cards mounted.

---

## Testing

`npm test` — 21 tests over the state layer, no browser needed. They run against the real
`catalog.json`, not a fixture, so the shipped data is covered too:

- the seeded state reproduces **$209.87 / $260.79 / $50.92** to the cent
- "N selected" counts distinct products per step (2 / 1 / 2 / 1, as in the design)
- variant independence, per-variant review rows and labels, variant price overrides
- quantity clamping, row removal at zero, totals recalculating
- single-select replaces rather than stacks; accordion open/collapse
- save → restore round-trip; stale-schema, unknown-product, corrupt-JSON and
  required-item-quantity handling

On top of that I drove the production build in a real browser over CDP to confirm the flows the
brief calls out: switch to Black → stepper reads 0 while White ×1 stays in the summary; edit a
quantity from the review panel → the card follows; save → reload → everything restored,
including the active variant.

---

## Project structure

```
public/
  data/catalog.json        # the whole catalog + seeded state
  assets/                  # product images, swatches, step icons (exported from Figma)
server/index.js            # optional catalog API (bonus)
src/
  data/                    # types + fetch/validation layer
  state/                   # reducer, selectors, persistence, context, tests
  components/
    builder/               # accordion, step, product card, variant selector
    review/                # review panel, rows, totals footer
    ui/                    # stepper, price, icons, toasts
  styles/                  # design tokens + global reset
```

---

## What I'd do next

- Component/interaction tests (React Testing Library) alongside the state tests.
- Real routes for `Learn More` and a checkout flow.
- Per-variant product photography, so selecting Black swaps the card image.
- A sticky mobile summary bar (total + Checkout) — useful, but not in the design, so left out.
- Server-persisted systems keyed to an account, with the localStorage payload as the offline
  fallback.

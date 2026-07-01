# Dashboard Generator — Offline BI Toolkit (Pilot)

A local-only dashboard generator for Excel/CSV files. Upload a file, get
automatic column detection, validation, suggested KPIs and charts, a
customizable Power-BI-style dashboard, reusable templates, and exports —
**with zero network access**. Every byte of your data stays in your
browser tab.

## Quick start

Open **`dist/index.html`** directly in a browser (double-click it, or
`File → Open`). That's it — no server, no install, no build step. It is a
single ~1.4MB HTML file with everything (UI, logic, SheetJS, Chart.js)
bundled inside it.

To rebuild it from source after editing files in `src/`:

```bash
node build.js
```

## Why this is genuinely offline

- **No `fetch`, no `XMLHttpRequest`, anywhere in the codebase.** That's a
  checkable fact, not a claim — `grep -r "fetch(\|XMLHttpRequest" src/`
  returns nothing.
- **No CDN links, no web fonts, no external `<script src>`/`<link>`.**
  The dist build inlines the two vendor libraries (SheetJS for
  Excel parsing, Chart.js for charts) directly into the HTML file.
- **Files are read with `FileReader`**, entirely client-side. Nothing is
  ever uploaded anywhere.
- **Persistence uses the browser's own `localStorage`** (templates and
  dataset history) — not a remote database. It degrades gracefully to
  in-memory storage if `localStorage` is unavailable (e.g. inside a
  sandboxed preview), with a visible warning so nothing is silently lost
  without you knowing.
- **The "Export as HTML" feature produces a fully standalone file too** —
  it embeds the Chart.js source and a static snapshot of your dashboard,
  so the exported report has no dependency on this app, your data, or the
  internet, ever again. This is verified in the test suite by loading the
  exported file in a completely separate environment.

## What's implemented (pilot scope)

- **Upload**: pre-upload checklist, drag-and-drop or file picker, CSV and
  Excel (`.xlsx`/`.xls`/`.xlsm`) support, two built-in sample datasets.
- **Automatic schema detection**: number / date / boolean / categorical /
  text / empty, with per-column stats (min/max/avg, distinct count, null
  count, date range).
- **Validation layer**: clear, specific errors (empty file, no data rows)
  and warnings (missing values, duplicate rows, duplicate/blank headers,
  likely-ID columns, constant columns) — never a silent failure.
- **Data preview**: paginated table with type badges per column.
- **Suggested KPIs and charts**, generated from the detected schema.
- **Custom metric builder**: count, sum, average, min, max, distinct
  count, ratio, percentage, growth (period-over-period).
- **Custom chart builder**: bar, line, donut.
- **Visuals**: KPI cards, bar/line/donut charts, data tables.
- **Filters/slicers**: categorical multi-select, numeric range, date
  range — applied live across all KPIs and charts.
- **Dashboard customization**: add/remove/reorder/resize widgets.
- **Templates**: save the current widget layout (not the data), matched
  to future files by a schema signature (column names + detected types),
  with graceful partial-apply when a file is similar-but-not-identical.
- **Dataset history**: metadata only (name, size, columns, timestamp) —
  deliberately **never the row data itself**, so the app doesn't become a
  second copy of your sensitive data at rest.
- **Export**: standalone self-contained HTML, and native browser
  print-to-PDF (dedicated print stylesheet).

## Sensitive-data-friendly design choices

- Dataset history stores column *names and types*, never values.
- Templates store widget *configuration*, never values.
- No analytics, no telemetry, no error reporting to any remote service.
- A visible "100% local · no network calls" badge is always on screen.

## Project structure

```
src/            App source (readable, one concern per file)
  core.js         Pure data-engineering logic (parsing, types, validation,
                  aggregation, suggestions) — framework-free, used by both
                  the browser app and the Node test suite unmodified.
  app.js          State, storage, navigation shell.
  charts.js       Chart.js adapter.
  export.js       Standalone HTML report export.
  view-*.js       One file per screen (upload/preview/build/dashboard/
                  templates/datasets).
  styles.css      Design system ("Slate & Ember": system fonts only —
                  no web fonts, so it stays genuinely offline).
vendor/         Vendored SheetJS + Chart.js (fetched once via npm, then
                inlined into dist/index.html at build time).
tests/
  core.test.js    64 unit tests for core.js (parsing edge cases, type
                  detection, validation, every aggregation op, filters,
                  schema signatures).
  smoke.test.js   35 end-to-end tests using jsdom: drives the actual
                  upload → preview → build → dashboard → template →
                  export flow through real DOM events, not mocks.
sample-data/    Example CSVs, including deliberately messy ones (missing
                headers, duplicate rows, mixed date formats, N/A values)
                used for manual QA.
build.js        Bundles everything into dist/index.html.
dist/index.html The single-file deliverable.
```

## Running the tests

```bash
node tests/core.test.js     # 64 unit tests
node tests/smoke.test.js    # 35 end-to-end tests (jsdom)
```

Both are plain Node scripts with zero test-framework dependency, so they
run anywhere Node runs. `smoke.test.js` additionally validates the actual
built `dist/index.html` bundle, not just the dev sources.

## Known limitations / roadmap (this is a pilot, per the brief)

These were consciously deferred to keep the pilot honest and testable
rather than sprawling:

- **Date parsing ambiguity**: for ambiguous slash-dates like `5/1/20`
  where both day-first and month-first are valid, the parser assumes
  day-first (international convention) and only falls back to
  month-first when day-first would be an invalid month. There's no way
  to fully resolve this without a locale hint — a future version could
  ask the user to confirm when ambiguity is detected.
- **Arabic-Indic numerals** (`١٢٣`) aren't auto-converted to numbers yet;
  they're still usefully detected as categorical when repeated.
- **Widget reordering** uses up/down buttons rather than native
  drag-and-drop, for reliability and keyboard accessibility; true
  drag-and-drop is a natural next step.
- **One sheet at a time** for Excel files (the first sheet is used);
  multi-sheet support is a natural extension.
- **~60MB file-size guard** on uploads, since this is a single browser
  tab holding everything in memory, not a backend.
- Only one XLSX sheet is currently surfaced in the picker; sheet
  selection UI would be a quick follow-up.

## Hardening notes (what "tested with real datasets and edge cases" means here)

The test suite specifically exercises: empty files, header-only files,
single-row/single-column files, duplicate and blank headers, ragged rows
(more/fewer fields than headers), quoted fields with embedded commas and
escaped quotes, CRLF vs LF line endings, UTF-8 BOM, mixed date formats in
one column, numbers with thousands separators and percent signs, very
large numbers, negative numbers, identifier-like columns being excluded
from numeric KPI suggestions, zero-denominator ratios (returns `null`,
never `Infinity`/`NaN` leaking into the UI), and template matching against
both identical and incompatible file structures.

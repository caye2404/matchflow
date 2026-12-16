<p align="center"><img src="assets/matchflow-mark.svg" width="80" alt="MatchFlow logo"></p>

# MatchFlow

**Private, open-source spreadsheet reconciliation.** Compare two datasets without uploading them to a server.

Built by [CayeLab](https://github.com/caye2404). MIT licensed · English / Español / Português · v1.2.0

**[Launch MatchFlow — free, no signup](https://caye2404.github.io/matchflow/)** · [Report a bug or request a feature](https://github.com/caye2404/matchflow/issues)

[![Verify MatchFlow](https://github.com/caye2404/matchflow/actions/workflows/ci.yml/badge.svg)](https://github.com/caye2404/matchflow/actions/workflows/ci.yml)

## Project overview · CayeLab

**Version:** 1.2.0 · Public source code · Browser-based tool.

- Import and compare tabular data with a local-first approach.
- Review discrepancies and suggestions before making decisions.
- Reuse reconciliation profiles and export results.
- No account required; the application is not a substitute for professional financial review.

[Developer portfolio](https://github.com/caye2404) · [CayeLab](https://cayelab-web.pages.dev/)

The detailed usage instructions, privacy constraints and version history below remain the reference for this project.

## Built for real reconciliation work

| Import | Compare | Review | Export |
|---|---|---|---|
| CSV, TSV, XLSX and worksheet selection | Exact amounts and composite keys | Exceptions, partial payments, manual suggestion decisions | Full CSV and five-sheet Excel workbook |

**Privacy by design:** no file upload, backend, analytics or runtime packages. See the [audit scope](AUDIT.md), [security policy](SECURITY.md) and limitations below. Do not use MatchFlow alone to authorize payments.

## Quick start

1. Open `index.html` in a modern browser (Chrome/Edge recommended). No installation or account is required.
2. Click **Try example data** or select two CSV, TSV or XLSX files.
3. Select the worksheet if importing XLSX; inspect the first five rows and data-quality counts. Map the unique ID and amount columns for each file. Set each numeric locale explicitly.
4. Run reconciliation, inspect exceptions, and export the complete CSV report.

You can also serve the directory from any static web host. The application is a standalone HTML file; no runtime packages, API, analytics or external resources are required. A restrictive content security policy blocks network connections. The optional GitHub link is an ordinary external navigation.

## Why MatchFlow?

- Compare invoices with payments, bank records with internal exports, inventory values or other key-based datasets.
- Exact integer-cent comparisons and configurable nonnegative tolerance.
- Explicit six-way classification: matched, amount difference, only A, only B, duplicate key, invalid data.
- Duplicate keys are never arbitrarily paired or declared reconciled.
- CSV quoting, semicolon/tab delimiters, two numeric locales, and leading-zero text keys.
- Search, status filters, full report export, and a responsive trilingual interface.

## Smart Match (v0.2)

Enable Smart Match to review possible pairs among otherwise unmatched, unique, valid records. A suggestion requires **exactly equal amounts**, normalized key equality (case, accents, punctuation and whitespace) or a single-character insertion, deletion or substitution, and at least five normalized characters. Ambiguous pairs are omitted on both sides. Duplicate and invalid records are excluded. The comparison budget is 50,000 candidate comparisons; if exhausted, no partial suggestions are returned. Suggestions are not verified payments, do not alter the exact report, and have a separate CSV export with a reason and source rows. Short IDs and keys longer than 128 characters are excluded. Smart Match does not perform date matching, composite-key suggestions or currency detection.

## Financial review (v0.3)

Use A for invoices and B for payments, with the same currency and shared reference column. Enable Financial review to inspect non-exact same-key groups (including one-to-many, many-to-one, many-to-many and one-to-one differences). It sums signed integer cents with BigInt, reports the exact totals and difference, and labels equal totals, possible partial payments, possible overpayments, zero totals and signed adjustments. Negative entries may represent credit notes or other adjustments; their meaning must be verified manually. Duplicate rows may be accidental duplicates, so no group is marked reconciled. Invalid amounts and absent references are excluded from financial suggestions, but remain in the original report. The separate export lists every group with source row references. No subset search across unrelated references, cross-currency allocation or automatic credit-note application is implemented.

## Import preview (v0.4)

Select any supported worksheet from each XLSX file independently. CSV/TSV and XLSX show up to five sample rows and eight columns (selected key and amount first), plus full-dataset counts of missing keys and invalid amounts under the chosen numeric locale. Changing a sheet or mapping invalidates the previous reconciliation. An unreadable worksheet blocks reconciliation until a valid one is selected. Preview is local and does not modify files. Same-column mappings are blocked; headers must still be unique, nonempty, and in the first nonempty row.

## Composite keys (v0.4.1)

Choose a primary and optional second reference column in each dataset, for example invoice number + supplier ID, or invoice + date (exact text, no date parsing). Both datasets must use the same component order and distinct key/amount columns. Blank components are invalid. Tuple encoding is collision-safe; composite keys are shown and exported as JSON arrays of strings. Case folding is optional and applies to both components. Exact matching and same-reference financial review support composite keys; fuzzy Smart Match is deliberately disabled for them. This release supports exactly two key columns, not arbitrary-length mappings.

## Local worker (v0.5)

Exact matching, Smart Match and financial review execute off the main UI thread via an embedded Blob Web Worker. The app reports real processing stages (not estimated percentages); cancellation terminates the worker, discards partial results and allows another run. Changing files or settings cancels stale work. No network access or server is required; the CSP allows only local Blob workers and still blocks connections. Modern browsers with Web Worker support are required. XLSX import parsing still uses the main thread; export generation runs in a local worker.

## Professional reports (v0.6)

Financial overview shows counts and exact totals of all valid amounts, including duplicates; invalid amounts are excluded and counted. These are source totals, not a cleared balance, and require a common currency. Export a local XLSX workbook with Summary, All results, Exceptions, Smart suggestions and Financial review sheets, including mapping options and review states. Money and identifiers are text to preserve precision and avoid formula execution; counts are numeric. No formulas, macros or external connections. Excel cell/row limits and a 150 MB archive cap apply; CSV is the fallback. Export generation runs in a local worker. Smart suggestions support manual acceptance/rejection with optional notes.

## Manual suggestion review (v0.6.1)

Each Smart Match suggestion can be accepted, rejected or marked pending, with an optional note of up to 500 characters. Review decisions and timestamps appear in CSV and Excel exports. All suggestions are accessible through pagination (50 per page). Decisions are session-only and reset on a new run or changes to source/mapping settings. Export before making changes. Accepting a suggestion does not change the exact reconciliation report, clear a payment, or modify source data. Financial group review remains read-only.

## Global experience (v0.7)

Select English, Spanish or Brazilian Portuguese in the header. Main interface labels, result states and review controls are translated; technical parser errors, source headers and exported machine-readable field names remain in English or their original language. Keyboard skip link, focus outlines, workflow navigation and larger controls improve usability. No formal accessibility certification or native screen-reader audit has been completed.

## Português

Compare duas planilhas CSV, TSV ou XLSX sem enviar arquivos a servidores. Selecione as chaves, as colunas de valores e o formato numérico. Revise diferenças e duplicidades e exporte os relatórios. As sugestões não confirmam pagamentos automaticamente.

## Background exports (v0.8)

All four exports (XLSX, full CSV, suggestion CSV and financial CSV) are generated in a local worker. Cancel export retains reconciliation results; changing source files or settings cancels stale exports. Exports reflect the state at the time the export button is pressed. Large XLSX generation still uses memory and remains subject to prior limits. XLSX input parsing, preview counts, structured cloning and rendering still run on the main thread. No uploads or runtime dependencies.

## Release candidate audit (v0.9)

Source references retain CSV line numbers (including multiline quoted records) and worksheet row numbers. Same-column key/amount mappings are rejected. Display and CSV amounts use integer formatting rather than floating-point division. XLSX rejects duplicate cells, invalid shared-string indices and unsupported XML declarations, and checks ZIP entry bounds. See [AUDIT.md](AUDIT.md) for the scope and remaining risks.

## Background delimited imports (v1.0.1)

CSV, TSV and TXT parsing runs in independent local workers per dataset. Cancel an import or replace its file without retaining stale results. The 20 MB file limit remains; XLSX parsing, preview quality counts and rendering still use the main thread. No new dependencies or uploads.

## Local sessions (v1.1)

Save the current reconciliation to a local JSON file, containing imported data snapshots, mappings and manual review decisions. Reopen it to recalculate results; decisions are restored only to identical fresh suggestions. Invalid session files do not replace current work. A valid file prompts before replacing existing work. Sessions are plaintext, not encrypted; keep them private. No automatic storage or sync. Maximum 64 MiB, 2 million cells and 50,000 reviews. Full original workbook contents are not retained, only the selected imported tables. Save generation uses a worker; validation on reopen uses the main thread.

## Reusable profiles (v1.2)

Import two datasets, map columns and settings, name your profile and export its JSON file. On another reconciliation, import new datasets and open the saved profile. Exact column names must be present on the correct side; a missing column prevents any settings change. Applying a valid profile clears old results after confirmation and does not run reconciliation automatically. Profiles include names and rules only, not source records, filenames, totals or review notes. Column names and profile names may themselves be sensitive. No browser persistence or upload. Maximum 128 KiB per profile.

## Limitations and assumptions

This is an open-source spreadsheet reconciliation tool, not a certified accounting system. It matches a unique single or composite text key on each side and two-decimal amounts in the same currency. It does not infer currencies, automatically allocate or clear partial payments or grouped records, calculate formulas, or automatically reconcile fuzzy matches. Keys are trimmed, and case folding is opt-in. Use text CSV exports to preserve formatted identifiers and leading zeroes. XLSX reads the selected worksheet (first by default), cached values and raw cell contents, not formatting; old XLS, macros, encrypted and ZIP64 workbooks are unsupported. Empty rows are omitted; report row references preserve the starting physical CSV line or worksheet row (implicit XLSX row numbers are inferred sequentially). The import limit is 20 MB per file and expanded XLSX entries are capped at 100 MB. Reconciliation and both review engines execute in a local Web Worker. XLSX import parsing, preview quality counts, result rendering and structured cloning still run on the main thread and may briefly block for large files. The 20 MB limit remains; memory and speed depend on the browser and device. The visible table shows up to 300 results; export contains all. Spreadsheet exports escape potentially dangerous formula prefixes; some spreadsheet software may treat escaped values as text. Review duplicates, invalid values, data formats and source totals before taking financial action.

## Development

Requires Node.js 22+ to rebuild or run unit tests; runtime has no Node dependency.

```sh
npm test
npm run build
```

Optional browser tests: install Python Playwright 1.52.0, openpyxl 3.1.5 and the relevant browser engines, then run `python tests/browser-smoke.py`. Set `MATCHFLOW_BROWSER=firefox` or `MATCHFLOW_BROWSER=webkit` to select an alternative engine. Set `CHROMIUM_PATH` if using system Chromium. The browser tests inject the built HTML into an isolated page and checks example reconciliation, filtering, searching, export, language switching, a compressed XLSX fixture, mobile overflow and no outgoing HTTP requests during use. These tests do not verify a public deployment or native Safari on macOS/iOS.

## Publish

This project is hosted at [caye2404/matchflow](https://github.com/caye2404/matchflow). To deploy your own copy, serve `index.html` from any static host or enable GitHub Pages from `main` / root. The CI workflow runs unit tests and verifies the built HTML matches its sources. See [PUBLISH.md](PUBLISH.md).

## Support and roadmap

If MatchFlow saves you time, star the repository, report a reproducible issue, or contribute a fix. GitHub Sponsors can be activated by the maintainer once approved; no payment link is currently claimed to be active. Planned: arbitrary-length keys and date normalization, cross-reference allocation review, additional workbook compatibility tests and persistent local review history.

## Español

MatchFlow permite comparar dos planillas localmente sin enviar datos a un servidor. Seleccioná las columnas de identificación e importe, indicá los formatos numéricos, ejecutá la conciliación y revisá las diferencias. Los duplicados se marcan para revisión, nunca se emparejan automáticamente. Esta versión compara claves únicas e importes de dos decimales; no sustituye una auditoría profesional.

Smart Match (opcional) sugiere pares de claves similares con el mismo importe exacto. Nunca confirma pagos automáticamente ni modifica los resultados originales. Descargá las sugerencias por separado y revisalas antes de actuar.

La revisión financiera agrupa referencias compartidas, calcula diferencias exactas y señala posibles pagos parciales o excedentes. Los ajustes negativos requieren revisión; no se confirma ningún pago automáticamente.

See [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md) and [LICENSE](LICENSE).

# matchflow.

**Private, open-source spreadsheet reconciliation.** Compare two datasets without uploading them to a server.

Built by [CayeLab](https://github.com/caye2404). MIT licensed · English / Español · v0.1.0

## Quick start

1. Open `index.html` in a modern browser (Chrome/Edge recommended). No installation or account is required.
2. Click **Try example data** or select two CSV, TSV or XLSX files.
3. Map the unique ID and amount columns for each file. Set each numeric locale explicitly.
4. Run reconciliation, inspect exceptions, and export the complete CSV report.

You can also serve the directory from any static web host. The application is a standalone HTML file; no runtime packages, API, analytics or external resources are required. A restrictive content security policy blocks network connections. The optional GitHub link is an ordinary external navigation.

## Why MatchFlow?

- Compare invoices with payments, bank records with internal exports, inventory values or other key-based datasets.
- Exact integer-cent comparisons and configurable nonnegative tolerance.
- Explicit six-way classification: matched, amount difference, only A, only B, duplicate key, invalid data.
- Duplicate keys are never arbitrarily paired or declared reconciled.
- CSV quoting, semicolon/tab delimiters, two numeric locales, and leading-zero text keys.
- Search, status filters, full report export, and a responsive bilingual interface.

## Limitations and assumptions

This is a first public-release candidate, not a certified accounting system. It matches one unique text key on each side and two-decimal amounts in the same currency. It does not infer currencies, merge partial payments, reconcile one-to-many records, calculate formulas, or perform fuzzy matching. Keys are trimmed, and case folding is opt-in. Use text CSV exports to preserve formatted identifiers and leading zeroes. XLSX reads the first worksheet, cached values and raw cell contents, not formatting; old XLS, macros, encrypted and ZIP64 workbooks are unsupported. Empty rows are omitted; report row numbers are logical record positions, not necessarily physical file line or sheet row numbers. The import limit is 20 MB per file and expanded XLSX entries are capped at 100 MB. Very large files may temporarily freeze the browser. The visible table shows up to 300 results; export contains all. Spreadsheet exports escape potentially dangerous formula prefixes; some spreadsheet software may treat escaped values as text. Review duplicates, invalid values, data formats and source totals before taking financial action.

## Development

Requires Node.js 22+ to rebuild or run unit tests; runtime has no Node dependency.

```sh
npm test
npm run build
```

Optional browser tests: install Python Playwright and Chromium, then run `python tests/browser-smoke.py`. Set `CHROMIUM_PATH` if using system Chromium. The browser test injects the built HTML into an isolated page and checks example reconciliation, filtering, searching, export, language switching, a compressed XLSX fixture, mobile overflow and no outgoing HTTP requests during use. It does not verify a public deployment.

## Publish

Create a public repository named `matchflow` under the intended GitHub account, upload the contents of this project (including hidden `.github`), and set GitHub Pages to deploy from `main` / root, or serve `index.html` from another static host. The CI workflow runs unit tests and verifies the built HTML matches its sources. See [PUBLISH.md](PUBLISH.md).

## Support and roadmap

If MatchFlow saves you time, star the repository, report a reproducible issue, or contribute a fix. GitHub Sponsors can be activated by the maintainer once approved; no payment link is currently claimed to be active. Planned: sheet selection, multi-column keys, partial-payment matching, worker-based processing, richer reports, Portuguese and additional workbook compatibility tests.

## Español

MatchFlow permite comparar dos planillas localmente sin enviar datos a un servidor. Seleccioná las columnas de identificación e importe, indicá los formatos numéricos, ejecutá la conciliación y revisá las diferencias. Los duplicados se marcan para revisión, nunca se emparejan automáticamente. Esta versión compara claves únicas e importes de dos decimales; no sustituye una auditoría profesional.

See [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md) and [LICENSE](LICENSE).

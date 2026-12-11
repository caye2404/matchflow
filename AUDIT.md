# Release candidate audit — v0.9

This is a maintainer code review, not an independent security audit or accounting certification.

## Findings addressed

- Blank and multiline CSV records previously shifted source references. Preserve physical start lines and original XLSX row numbers.
- Floating-point conversion could round large integer-cent differences. Use BigInt-based formatting for UI and CSV.
- A single key could also be selected as the amount, allowing misleading matches. Block overlapping columns at the engine and UI.
- Malformed XLSX duplicate entries/cells, invalid shared string references, out-of-bounds ZIP entries and XML DTD declarations now fail explicitly. Boolean cells are not treated as numeric amounts.

## Required verification

- Existing unit tests, additional regression tests, built HTML reproducibility, browser smoke, independent XLSX reader, no outgoing HTTP requests.
- Browser test covers sparse worksheet rows and CSV physical line numbers. Existing 10,000 records per side fixture retained.

## Remaining limitations

- No independent security or financial audit. CI is configured to verify Chromium, Firefox and WebKit; consult the latest successful required check for actual results. Native Safari and assistive technologies remain unverified.
- XLSX reader uses cached values and does not calculate formulas or preserve number formatting. ZIP64/encrypted files unsupported. Not a comprehensive ZIP validator; CRC validation on import remains pending.
- Currency identification, account allocation, date normalization, durable review history and import offloading remain pending.
- CSV spreadsheet applications may reinterpret IDs; use XLSX output for literal text. Exact comparison assumes one currency and two decimal places. Never use automated matching alone to authorize payments.

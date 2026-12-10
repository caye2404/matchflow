# Release checklist — v0.1.0

## GitHub

Create a new public repository `matchflow` at https://github.com/new (select the personal account `caye2404`, not a client project). The project is prepared for MIT licensing; no proprietary code or company data is included. From the extracted directory, if Git and a GitHub login are configured:

```sh
git init -b main
git add .
git commit -m "feat: initial MatchFlow release"
git remote add origin https://github.com/caye2404/matchflow.git
git push -u origin main
```

Alternatively create the repository with GitHub CLI (requires `gh auth login`):

```sh
git init -b main
git add .
git commit -m "feat: initial MatchFlow release"
gh repo create caye2404/matchflow --public --source=. --remote=origin --push
```

Set description: `Private, open-source spreadsheet reconciliation — compare CSV and XLSX without uploads.` Suggested topics: `reconciliation`, `csv`, `xlsx`, `accounting`, `privacy`, `local-first`, `javascript`, `spreadsheet`, `open-source`.

In Settings → Pages choose Deploy from a branch → main → / (root). Check the resulting site URL in GitHub Settings rather than assuming a deployment exists. Enable Issues and private vulnerability reporting if available. Confirm the Actions checks pass. Create a release tagged `v0.1.0` and attach the standalone HTML. Add the live Pages URL to the README after verifying it. Update the GitHub header link from the account profile to the actual repository in `src/template.html`, rebuild, and commit.

## Funding

Apply at https://github.com/sponsors/accounts and complete identity/payout requirements. Only after sponsorship is enabled, add `.github/FUNDING.yml` with `github: caye2404` (verify the profile accepts donations first). Suggested tiers: $3 supporter, $5 contributor, $15 professional, $50 business sponsor; no guarantee of income. Do not promise priority support until you have a way to deliver it. No sponsorship link is activated by this project as delivered.

## Launch copy

**English:** I built MatchFlow, a free and open-source spreadsheet reconciliation tool. Compare invoices, payments or any two CSV/XLSX datasets directly in your browser. No account, no uploads, no tracking. Duplicate keys are flagged instead of silently matched. Feedback and contributions welcome.

**Español:** Desarrollé MatchFlow, una herramienta gratuita y de código abierto para conciliar planillas. Compará facturas, pagos y archivos CSV/XLSX sin subir tus datos a ningún servidor. Los duplicados quedan señalados para revisión. Busco usuarios que la prueben y aporten ideas.

Share the verified repository and demo links on LinkedIn, appropriate open-source communities and Show HN when the application is publicly accessible. Avoid fake stars, unsolicited bulk messages and fabricated benchmarks.

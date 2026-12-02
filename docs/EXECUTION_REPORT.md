# Test Execution Report

**Status: not yet executed.**
This project was authored in a sandbox with no network access to saucedemo.com and no browser binaries, so the suite
was validated statically only (`tsc --noEmit` passes; `playwright test --list` lists 111 entries = 36 tests x 3 browsers + 3 login setups, one per browser).
No pass/fail numbers are claimed here.

## Generate the real report
```bash
npm ci && npx playwright install --with-deps
npm test                 # runs all browsers in parallel
npm run summary          # writes reports/EXECUTION_REPORT.md (totals, per browser, per spec, failures, slowest)
npm run report           # interactive HTML report with traces and screenshots
```
In CI, the same Markdown is written to the GitHub job summary and the full `reports/` folder is uploaded as an artifact.

## Fill in after the first run
| Browser | Total | Passed | Failed | Flaky | Duration |
|---|---|---|---|---|---|
| chromium | 36 | | | | |
| firefox | 36 | | | | |
| webkit | 36 | | | | |

# Execution Evidence Record

The run-specific report is generated at `reports/EXECUTION_REPORT.md`.
The machine-readable evidence inventory is
`reports/evidence-manifest.json`.

## Validation completed for the reporting update

| Check | Result |
|---|---|
| TypeScript type-check | Passed (`npm run typecheck`) |
| Playwright test collection | 117 entries collected: 38 functional tests per browser plus 3 authentication setup projects |
| Browser execution after this reporting update | Not completed in this environment |
| Chromium / Firefox / WebKit pass-fail status | Not verified by this update |

The local Playwright browser cache was unavailable, so a real browser
run was not completed here. A test-listing command confirms collection
only; it is not execution evidence and must not be reported as a pass.

## Generate a fresh three-browser execution

Run from the repository root after installing dependencies and browsers
and configuring the target environment:

```bash
npm ci
npx playwright install chromium firefox webkit
npm test
npm run summary
npm run evidence
npm run report

Notes / defects found: _to be completed_
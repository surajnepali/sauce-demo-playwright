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

Notes / defects found: _to be completed_
# Automation Architecture and Key Decisions

## Layers
```
Specs (tests/)            what is verified; assertions live here
   |
Fixtures (src/fixtures)   wiring: page objects, diagnostics, logged-out override
   |
Page objects (src/pages)  how the UI is driven; locators + actions
   |
Data / Utils (src/data, src/utils)   catalogue, users, customers, price maths
```
Specs never contain selectors; page objects never contain business assertions.

## Key decisions
| Decision | Why |
|---|---|
| Page objects + custom fixtures | One place to fix when the UI changes; specs read like the user journey |
| `getByTestId` (set to `data-test`) and `getByRole` | Survive layout/CSS changes; no XPath |
| Login once via `setup` project + `storageState` | Removes login from ~100 tests; faster and less flaky. Login tests opt out with `loggedOut` |
| Catalogue in `src/data/products.ts`, prices in cents | One source of truth; no float errors; tests assert against expected data, not against what the page happens to show |
| Totals asserted as arithmetic (subtotal = sum, total = subtotal + tax) | Catches calculation bugs without hard-coding every combination |
| Auto-waiting + web-first assertions, zero `waitForTimeout` | Removes the main cause of flakiness. `test.slow()` used only for `performance_glitch_user` |
| `test.step` in the E2E journey | Report shows exactly which step failed |
| Data-driven negative cases (arrays in `src/data`) | New case = one data row |
| Independent tests, `fullyParallel: true` | Cart lives in each test's own browser context, so no cleanup and safe parallelism |
| Diagnostics fixture | Failing tests carry URL + console/page errors in the report, not only a screenshot |
| Trace on first retry, screenshot + video on failure | Debug CI failures without re-running; keeps artifacts small on green runs |
| Retries: 0 locally, 1 in CI | Retry detects flakiness (shown as "flaky" in report) instead of hiding it |
| `forbidOnly` in CI | A stray `test.only` can't silently skip the suite |
| JSON + JUnit + HTML reporters | HTML for humans, JUnit for CI dashboards, JSON feeds `generate-summary.mjs` |

## Known limits
- SauceDemo has no API, so setup is UI-only (cookie-based session). On a real app, create data via API and keep UI tests short.
- Tax is asserted within 1 cent of 8% to tolerate rounding differences.

## Integrating into a team CI/CD pipeline
1. **PR gate (minutes):** run `@smoke` on Chromium for every pull request (workflow job `smoke`). Make it a *required status check* on `main` so broken journeys can't merge.
2. **Post-merge / nightly (full regression):** all three browsers in a matrix, in parallel (job `regression`). Add `--shard=1/N` per job if run time grows beyond ~10 minutes.
3. **Deploy pipeline:** after deploying to staging, trigger the suite with `BASE_URL=<staging>`; promote to production only if smoke passes. After a production deploy, run smoke read-only as a post-deploy check.
4. **Secrets:** credentials come from CI secrets (`SAUCE_PASSWORD`), never the repo.
5. **Visibility:** upload `reports/` as artifacts (HTML report, traces, JUnit); `npm run summary` writes the results table to the job summary; publish JUnit to the CI test dashboard; send nightly failures to the team channel.
6. **Flaky-test policy:** a test marked "flaky" in the report gets a ticket and is fixed or quarantined (`test.fixme` with ticket link) within the sprint. Don't raise retries to make it green.
7. **Ownership and review:** the QA lead reviews framework changes; developers add `data-test` attributes with new UI; each new feature ships with a smoke or regression test in the same PR.
8. **Metrics to watch:** pass rate, flaky rate, suite duration, and critical-flow coverage; review monthly.

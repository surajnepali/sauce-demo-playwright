# SauceDemo Playwright E2E Suite

Playwright + TypeScript suite covering the core e-commerce journey on https://www.saucedemo.com
(login, inventory, cart, checkout, order confirmation, negative scenarios).

**36 tests per browser** (plus 1 auth setup), run on Chromium, Firefox and WebKit.

## Prerequisites
- Node.js 18+ (20 recommended)
- Internet access to https://www.saucedemo.com

## Setup
```bash
npm ci
npx playwright install --with-deps      # downloads Chromium, Firefox, WebKit
cp .env.example .env                    # BASE_URL and SAUCE_PASSWORD (public demo value)
```

## Run
| Goal | Command |
|---|---|
| Everything, all browsers, parallel | `npm test` |
| One browser | `npm run test:chromium` (or `:firefox`, `:webkit`) |
| Smoke only (PR gate) | `npm run test:smoke` |
| By tag | `npx playwright test --grep "@negative"` |
| One file | `npx playwright test tests/cart/cart.spec.ts --project=chromium` |
| Watch it run | `npm run test:headed` |
| Interactive UI mode | `npm run test:ui` |
| Debugger | `npm run test:debug` |
| Control parallelism | `npx playwright test --workers=4` |

Tags: `@smoke`, `@regression`, `@negative`, `@e2e`, and feature tags `@auth @inventory @cart @checkout`.

## Reports and diagnostics
```bash
npm run report      # opens the interactive HTML report (reports/html)
npm run summary     # writes reports/EXECUTION_REPORT.md from reports/results.json
```
Outputs in `reports/`: `html/`, `results.json`, `junit.xml`, `test-results/` (screenshots, videos, traces).

- Screenshot and video are kept on failure; a **trace** is recorded on the first retry (CI retries once).
- Failing tests get a `failure-context` attachment: URL at failure plus browser console errors, page errors and failed requests.
- Open a trace: `npx playwright show-trace reports/test-results/<test>/trace.zip`

## Project layout
```
src/pages/       Page objects (login, inventory, cart, checkout): locators and actions, no assertions on business rules
src/fixtures/    Custom `test` with page-object fixtures + auto diagnostics fixture
src/data/        Users, product catalogue (price in cents), customers, negative-case tables
src/utils/       Price parsing/formatting, shared paths
tests/           Specs by feature: auth, inventory, cart, checkout; tests/setup = one-time login
scripts/         generate-summary.mjs (Markdown execution report)
docs/            TEST_CASES.md, ARCHITECTURE.md, EXECUTION_REPORT.md
.github/         CI workflow
```

## Documents
- [docs/TEST_CASES.md](docs/TEST_CASES.md): scenario list with IDs, steps, expected results
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): design decisions and CI/CD integration plan
- [docs/EXECUTION_REPORT.md](docs/EXECUTION_REPORT.md): how the execution report is produced and where to find it

## Conventions (enforced in review)
1. Locators: `getByTestId` (configured to `data-test`) or `getByRole`; no CSS/XPath chains.
2. No `waitForTimeout`; rely on auto-waiting and web-first `expect`.
3. Assertions live in specs; page objects expose locators and actions.
4. Every test is independent and parallel-safe; no shared state or ordering.
5. Test data comes from `src/data`; credentials from env, never hard-coded in specs.
6. Test titles start with a case ID (`TC-CART-002`) for traceability.

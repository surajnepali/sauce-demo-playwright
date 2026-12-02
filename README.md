# SauceDemo Playwright E2E Suite

Playwright + TypeScript suite covering the core e-commerce journey on https://www.saucedemo.com
(login, inventory, cart, checkout, order confirmation, negative scenarios).

**36 tests per browser** (plus 1 login setup per browser), run on Chromium, Firefox and WebKit. Playwright lists 111 entries in total: 3 x 36 tests + 3 setups.

## Prerequisites
- Node.js 18+ (20 recommended)
- Git (to push to GitHub and run CI)
- Internet access to https://www.saucedemo.com

## Setup
```bash
npm ci
npx playwright install --with-deps      # downloads Chromium, Firefox, WebKit
```

## Environments (demo, qa, uat, staging)
The target environment is chosen with `TEST_ENV` (default `demo`), which loads `.env.<name>`:

| Environment | Run all | Run smoke only |
|---|---|---|
| demo (default, local `.env.demo`, not committed) | `npm test` | `npm run test:smoke` |
| qa | `npm run test:qa` | `npm run test:smoke:qa` |
| uat | `npm run test:uat` | `npm run test:smoke:uat` |
| staging | `npm run test:staging` | `npm run test:smoke:staging` |

**Set up a new environment**
1. `copy .env.template .env.qa` (PowerShell) and fill in `BASE_URL` and the credentials.
2. `npm run test:qa`

- Only `.env.template` is committed. Every `.env.*` file, `.env.demo` included, is gitignored and stays on your machine; CI gets its values from GitHub (see below).
- No credential is hard-coded: specs only use `users.*`, which is built from the selected environment.
- Real environment variables (CI secrets) override the file, and an environment needs **no file at all** if CI provides every variable.
- Missing variables stop the run at once with the list of what is missing. The active environment and URL appear in the HTML report and in the execution summary.
- Any other name works too: `npx cross-env TEST_ENV=perf playwright test` loads `.env.perf`.
- Environments named `prod`/`production`/`live` are refused unless `ALLOW_PROD=true`.
- One-off file: `ENV_FILE=path/to/file` overrides the file for any environment.

## CI setup (GitHub Actions)
CI does not use env files. Create a GitHub **Environment** per target (`demo`, `qa`, ...) under Settings > Environments, add the variable `BASE_URL` and the credential secrets named in `.env.template`, and the workflow reads them. For `demo`, one command loads everything from your local `.env.demo` (needs the GitHub CLI):

```powershell
gh auth login
gh api --method PUT repos/<owner>/<repo>/environments/demo
Get-Content .env.demo | Where-Object { $_ -match '^[A-Z_]+=' } | ForEach-Object {
  $k, $v = $_ -split '=', 2
  if ($k -eq 'BASE_URL') { gh variable set $k --env demo --repo <owner>/<repo> --body $v }
  else { gh secret set $k --env demo --repo <owner>/<repo> --body $v }
}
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

### Running in CI
1. Create the GitHub Environment(s) and values as described above (`demo` is needed for pushes, PRs and the nightly run).
2. Push to `main`: the `regression` job runs all three browsers in parallel. Pull requests run the `smoke` job (6 smoke tests on Chromium).
3. To run another environment: **Actions > Playwright E2E > Run workflow**, then pick `demo`, `qa`, `uat` or `staging`.
4. Open a finished run for the results table (job summary) and download the `report-<environment>-<browser>` artifact for the HTML report, traces, screenshots and videos.
5. Make `smoke` a required status check under Settings > Branches so broken journeys cannot merge.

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
src/pages/       Page objects. BasePage (shared goto) > SecuredPage (shared header, product card) > Inventory/Cart/Checkout; LoginPage extends BasePage
src/fixtures/    Custom `test` with page-object fixtures + auto diagnostics fixture
src/config/      env.ts: selects, loads and validates the environment (TEST_ENV)
src/data/        Users (built from the environment), product catalogue (price in cents), customers, negative-case tables
src/utils/       Price parsing/formatting, shared paths
tests/           Specs by feature: auth, inventory, cart, checkout; tests/setup = one-time login per browser
scripts/         generate-summary.mjs (Markdown execution report)
docs/            TEST_CASES.md, ARCHITECTURE.md, EXECUTION_REPORT.md
.github/         CI workflow
```

## Troubleshooting
| Symptom | Fix |
|---|---|
| `npm` or `git` "not recognized" | Install Node.js / Git, then open a **new** terminal |
| `Missing required variables` | The environment file is missing or incomplete locally; in CI the GitHub Environment lacks `BASE_URL` or a secret. Names are listed in `.env.template` |
| `Executable doesn't exist` | Run `npx playwright install` |
| `npm ci` says package.json and package-lock.json are out of sync | Run `npm install` and commit `package-lock.json` |
| PowerShell: "variable '$negative' cannot be retrieved" | Quote tags: `--grep "@negative"` |
| `import can only be used in import()` | Stray `+` / `-` characters were copied into a file; remove them |
| A job passes only on retry | The report marks it **flaky**; fix the cause instead of adding retries |

## Documents
- [docs/TEST_CASES.md](docs/TEST_CASES.md): scenario list with IDs, steps, expected results
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): design decisions and CI/CD integration plan
- [docs/EXECUTION_REPORT.md](docs/EXECUTION_REPORT.md): how the execution report is produced and where to find it

## Conventions (enforced in review)
1. Locators: `getByTestId` (configured to `data-test`) or `getByRole`; no CSS/XPath chains.
2. No `waitForTimeout`; rely on auto-waiting and web-first `expect`.
3. Assertions live in specs; page objects expose locators and actions.
4. Every test is independent and parallel-safe; no shared state or ordering.
5. Test data comes from `src/data`; credentials come from the selected environment (env file locally, GitHub Environment in CI) via `users.*`, never hard-coded.
6. Test titles start with a case ID (`TC-CART-002`) for traceability.
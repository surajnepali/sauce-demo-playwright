
# SauceDemo Playwright E2E Suite

Playwright + TypeScript suite covering the core e-commerce journey on https://www.saucedemo.com
(login, inventory, cart, checkout, order confirmation, negative scenarios).

**36 tests per browser** (plus 1 login setup per browser), run on Chromium, Firefox and WebKit. Playwright lists 111 entries in total: 3 x 36 tests + 3 setups.

## Prerequisites
- Node.js 20 or newer (required by the locked `cross-env` dependency)
- Git (to push to GitHub and run CI)
- Internet access to https://www.saucedemo.com

## Setup
```bash
npm ci
npx playwright install --with-deps
```

## Environments (demo, qa, uat, staging)
The target environment is chosen with `TEST_ENV` (default `demo`), which loads `.env.<name>`. Create the local file from `.env.template` for each environment:

| Environment | Run all | Run smoke only |
|---|---|---|
| demo (default, local `.env.demo`, not committed) | `npm test` | `npm run test:smoke` |
| qa | `npm run test:qa` | `npm run test:smoke:qa` |
| uat | `npm run test:uat` | `npm run test:smoke:uat` |
| staging | `npm run test:staging` | `npm run test:smoke:staging` |

**Set up a local environment**
1. Copy `.env.template` to `.env.demo` for the default demo run, or to `.env.qa`, `.env.uat` or `.env.staging` for another environment (PowerShell: `Copy-Item .env.template .env.demo`).
2. Fill in `BASE_URL` and all seven username/password pairs.
3. Run the matching command, such as `npm test` or `npm run test:qa`.

- Only `.env.template` is committed. Every `.env.*` file, including `.env.demo`, is gitignored and stays on your machine. CI gets its values from GitHub (see below).
- No credential is hard-coded: specs only use `users.*`, which is built from the selected environment.
- Real environment variables (CI secrets) override the file, and an environment needs no file at all if CI provides every variable.
- Missing variables stop the run at once with the list of what is missing. The active environment and URL appear in the HTML report and in the execution summary.
- Any other name works too: `npx cross-env TEST_ENV=perf playwright test` loads `.env.perf`.
- Environments named `prod`/`production`/`live` are refused unless `ALLOW_PROD=true`.
- One-off file: `ENV_FILE=path/to/file` overrides the file for any environment.

## CI setup (GitHub Actions)
CI does not use env files. Create a GitHub Environment per target (`demo`, `qa`, ...) under Settings > Environments, add the variable `BASE_URL` and the credential secrets named in `.env.template`, and the workflow reads them.

For demo, values can be uploaded using GitHub CLI:

```powershell
gh auth login
gh api --method PUT repos/<owner>/<repo>/environments/demo

Get-Content .env.demo | Where-Object { $_ -match '^[A-Z_]+=' } | ForEach-Object {
  $k, $v = $_ -split '=', 2

  if ($k -eq 'BASE_URL') {
    gh variable set $k --env demo --repo <owner>/<repo> --body $v
  }
  else {
    gh secret set $k --env demo --repo <owner>/<repo> --body $v
  }
}
```

## Run

| Goal | Command |
|---|---|
| Everything, all browsers, parallel | `npm test` |
| One browser | `npm run test:chromium`, `npm run test:firefox`, or `npm run test:webkit` |
| Smoke only (PR gate) | `npm run test:smoke` |
| By tag | `npx playwright test --grep "@negative"` |
| One file | `npx playwright test tests/cart/cart.spec.ts --project=chromium` |
| Watch it run | `npm run test:headed` |
| Interactive UI mode | `npm run test:ui` |
| Debugger | `npm run test:debug` |
| Control parallelism | `npx playwright test --workers=4` or set `PW_WORKERS=4` |

Tags: `@smoke`, `@regression`, `@negative`, `@e2e`, and feature tags `@auth @inventory @cart @checkout`.

### Running in CI
1. Create the GitHub Environment(s) and values as described above (`demo` is needed for pushes, PRs and the nightly run).
2. Push to `main`: the `regression` job runs all three browsers in parallel. Pull requests run the `smoke` job (6 smoke tests on Chromium).
3. To run another environment: Actions > Playwright E2E > Run workflow, then pick `demo`, `qa`, `uat` or `staging`. Each matching GitHub Environment must define `BASE_URL` and all credential secrets listed in `.env.template`.
4. Open a finished run for the results table (job summary) and download the report artifact for the HTML report, traces, screenshots and videos.
5. Make `smoke` a required status check under Settings > Branches so broken journeys cannot merge.

## Reports and diagnostics

```bash
npm run report
npm run summary
```

Outputs in `reports/`: `html/`, `results.json`, `junit.xml`, `test-results/` (screenshots, videos, traces).

- Screenshot, video and trace are retained for failed tests, including failures on the first attempt. CI retries once so the report can also identify flaky tests.
- Failing tests get a `failure-context` attachment: URL at failure plus browser console errors, page errors and failed requests.
- Open a trace:

```bash
npx playwright show-trace reports/test-results/<test>/trace.zip
```

## Project layout

```text
src/pages/       Page objects
src/fixtures/    Custom test fixtures
src/config/      Environment configuration
src/data/        Test data
src/utils/       Reusable utilities
tests/           Feature-based test specifications
tests/setup/     Authentication setup
scripts/         Execution summary generation
docs/            Architecture and test documentation
.github/         CI workflow
```

## Troubleshooting

| Symptom | Fix |
|---|---|
| `npm` or `git` not recognized | Install Node.js / Git, then open a new terminal |
| Missing required variables | Check the environment file or GitHub Environment secrets |
| Executable doesn't exist | Run `npx playwright install` |
| Lockfile mismatch | Run `npm install` and commit `package-lock.json` |
| PowerShell tag errors | Quote tags: `--grep "@negative"` |
| Test passes only on retry | Investigate and fix the flaky test |

## Documents

- `docs/TEST_CASES.md`: scenario list with IDs, steps and expected results
- `docs/ARCHITECTURE.md`: design decisions and CI/CD integration plan
- `docs/EXECUTION_REPORT.md`: execution report

## Conventions

1. Locators: `getByTestId` (configured to `data-test`) or `getByRole`; no CSS/XPath chains.
2. No `waitForTimeout`; rely on auto-waiting and web-first `expect`.
3. Assertions live in specs; page objects expose locators and actions.
4. Every test is independent and parallel-safe; no shared state or ordering.
5. Test data comes from `src/data`; credentials come from the selected environment via `users.*`, never hard-coded.
6. Test titles start with a case ID (for example, `TC-CART-002`) for traceability.

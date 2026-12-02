
# Automation Architecture and Key Decisions

## Layers

```text
Specs (tests/)            what is verified; assertions live here
   |
Fixtures (src/fixtures)   wiring: page objects, diagnostics, logged-out override
   |
Page objects (src/pages)  how the UI is driven; locators + actions
   |
Data / Utils (src/data, src/utils)
                           catalogue, users, customers, price maths
   |
Config (src/config/env.ts)
                           selects, loads and validates the environment
```

Page objects use inheritance to avoid duplication:

- `BasePage` owns `goto()`.
- `BasePage.goto()` navigates and then calls the page's own `expectLoaded()`.
- `SecuredPage` owns the shared header and product-card locators.
- Inventory, Cart and Checkout inherit common authenticated-page behaviour.
- LoginPage extends BasePage.

Specs never contain selectors; page objects never contain business assertions.

## Key decisions

| Decision | Why |
|---|---|
| Page objects + custom fixtures | One place to fix when the UI changes; specs read like the user journey |
| `getByTestId` and `getByRole` | Stable locators that survive layout and CSS changes |
| Login once per browser using setup projects | Avoids repeating authentication across tests |
| Environment selected by `TEST_ENV` | Supports multiple environments without hardcoding credentials |
| Product catalogue in `src/data/products.ts` | One source of truth for expected product data |
| Prices stored in cents | Avoids floating-point arithmetic issues |
| Totals asserted through arithmetic | Detects subtotal, tax and total calculation problems |
| Auto-waiting and web-first assertions | Reduces flaky tests without arbitrary sleeps |
| `test.step()` | Makes the checkout journey easier to understand in reports |
| Data-driven negative scenarios | New negative cases can be added through test data |
| Independent tests and `fullyParallel` | Supports reliable parallel execution |
| Diagnostics fixture | Attaches failure context to test results |
| Trace, screenshot and video on failure | Supports debugging of failed test executions |
| One CI retry and zero local retries | Helps identify flaky tests without hiding failures |
| `forbidOnly` in CI | Prevents accidental execution of an incomplete test suite |
| HTML, JSON and JUnit reporters | Supports human-readable reports and CI integrations |

## Playwright configuration

The configuration supports:

- Chromium, Firefox and WebKit.
- Parallel test execution.
- Configurable worker count through `PW_WORKERS`.
- CI-specific retries.
- Environment metadata.
- HTML, JSON and JUnit reporting.
- Screenshot, video and trace retention on failure.
- Browser-specific authentication setup.

## Environment management

The environment is selected through `TEST_ENV`.

Supported environments:

- demo
- qa
- uat
- staging

Each environment has its own local `.env.<name>` file.

CI environments use GitHub Environment variables and secrets.

Environment validation happens before test execution.

Production environments require explicit permission through `ALLOW_PROD=true`.

## Authentication strategy

Authentication is performed through Playwright setup projects.

Each browser has its own authentication setup.

The authenticated storage state is reused by tests belonging to that browser.

Login tests use the logged-out fixture so they can test authentication independently.

Authentication state is stored locally and excluded from Git.

## Reporting and diagnostics

The framework generates:

- HTML reports
- JSON reports
- JUnit reports
- Screenshots on failure
- Videos on failure
- Playwright traces on failure

The diagnostics fixture attaches:

- Current URL
- Browser console errors
- Page errors
- Failed network requests

The execution summary is generated from the JSON report.

## CI/CD integration

### 1. Pull request smoke testing

Every pull request executes the Chromium smoke suite.

The smoke workflow should be configured as a required status check on the main branch.

### 2. Full regression

Pushes to main and scheduled nightly executions run the complete regression suite.

The regression workflow uses a browser matrix:

- Chromium
- Firefox
- WebKit

Each browser executes independently.

### 3. Environment-based testing

Manual workflow execution supports:

- demo
- qa
- uat
- staging

Each environment must have its own GitHub Environment configuration.

### 4. Deployment pipeline

A recommended deployment sequence:

```text
Code change
    |
Pull Request
    |
Chromium Smoke Tests
    |
Merge to Main
    |
Deploy to QA
    |
QA Smoke + Regression
    |
Deploy to UAT
    |
UAT Approval
    |
UAT Smoke + Regression
    |
Production Deployment
    |
Post-deployment Smoke Tests
```

Production testing should be explicitly authorized and should avoid destructive operations.

### 5. Reports and visibility

Upload reports as GitHub artifacts.

Publish JUnit results to the CI test dashboard.

Use the generated execution summary to communicate:

- Passed tests
- Failed tests
- Skipped tests
- Flaky tests
- Browser-specific failures
- Execution duration

### 6. Flaky-test management

A test that passes only after a retry should be investigated.

Do not increase retries just to make the suite green.

Create a defect or maintenance ticket for recurring flaky tests.

### 7. QA ownership

The QA Lead should:

- Review framework changes.
- Maintain test coverage.
- Review flaky tests.
- Monitor regression results.
- Coordinate locator changes with developers.
- Ensure new features include appropriate automated tests.

### 8. Metrics

Track:

- Pass rate
- Failure rate
- Flaky-test rate
- Regression execution duration
- Critical user journey coverage
- Browser-specific failures

Review these metrics regularly to maintain framework reliability.

## Known limitations

- SauceDemo does not provide a public API for test data setup.
- Authentication setup is therefore UI-based.
- Tax calculations allow a one-cent rounding tolerance.
- Selectors and product data are specific to SauceDemo.
- The framework architecture can be reused for other applications, but application-specific page objects and data must be replaced.

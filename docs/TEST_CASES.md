# Test Case / Scenario Document

Application: https://www.saucedemo.com | Automation: Playwright | Browsers: Chromium, Firefox, WebKit
Priority: P0 = release blocker, P1 = core, P2 = secondary. Type: Pos = positive, Neg = negative.
Users and the base URL come from the selected environment (`.env.<name>` locally, GitHub Environment in CI); the demo values are shown below.
Titles in the code start with the case ID, so every row below maps to a test by name (`npx playwright test -g "TC-CART-002"`).

## 1. Authentication (`tests/auth/login.spec.ts`)
| ID | Scenario | Type | Pri | Tags | Expected result |
|---|---|---|---|---|---|
| TC-LOGIN-001 | Login with valid user `standard_user` | Pos | P0 | smoke | Lands on `/inventory.html`, "Products" title visible |
| TC-LOGIN-002 | Login with `locked_out_user` | Neg | P0 | smoke | Error "Sorry, this user has been locked out."; stays on login |
| TC-LOGIN-003 | Unknown user / wrong password | Neg | P1 | negative | "Username and password do not match any user in this service" |
| TC-LOGIN-004 | Empty username | Neg | P1 | negative | "Username is required" |
| TC-LOGIN-005 | Empty password | Neg | P1 | negative | "Password is required" |
| TC-LOGIN-006 | Other non-locked users can log in (standard, problem, performance_glitch, error, visual) | Pos | P2 | regression | Each reaches the inventory page (5 tests) |
| TC-LOGIN-007 | Logged-out access to `/inventory.html`, `/cart.html`, `/checkout-step-one.html` | Neg | P1 | negative | Redirected to login with "You can only access..." error (3 tests) |
| TC-LOGIN-008 | Logout ends the session | Pos | P2 | regression | Login screen shown; protected page blocked afterwards |

## 2. Inventory (`tests/inventory/inventory.spec.ts`)
| ID | Scenario | Pri | Expected result |
|---|---|---|---|
| TC-INV-001 | Inventory page loads | P0 | Title "Products", 6 products, no cart badge |
| TC-INV-002 | Each product shows name, price, image, "Add to cart" (6 tests) | P1 | Price equals catalogue value in `src/data/products.ts` |
| TC-INV-003 | Sorting: A-Z, Z-A, price low-high, price high-low (4 tests) | P2 | Displayed order matches expected order |

## 3. Cart (`tests/cart/cart.spec.ts`)
| ID | Scenario | Pri | Expected result |
|---|---|---|---|
| TC-CART-001 | Add one product | P0 | Badge = 1; cart shows the product, quantity 1, correct price |
| TC-CART-002 | Add three products | P0 | Badge = 3; cart has exactly those products; each quantity 1 and correct price; non-added product absent |
| TC-CART-003 | Remove from inventory page | P1 | Badge decrements; disappears at 0 |
| TC-CART-004 | Remove from cart page | P1 | Item removed, count and badge updated |
| TC-CART-005 | Continue shopping keeps cart | P2 | Badge persists; item shows "Remove" |

## 4. Checkout and confirmation (`tests/checkout/`)
| ID | Scenario | Type | Pri | Expected result |
|---|---|---|---|---|
| TC-CHK-001 | Full purchase: add 2 items, verify cart, valid customer info, verify overview, finish | Pos | P0 | Overview lists both items; subtotal = sum of prices; tax ≈ 8%; total = subtotal + tax; confirmation "Thank you for your order!" with dispatch text; cart empty afterwards |
| TC-CHK-002 | Total calculation for a single item | Pos | P1 | Subtotal = item price; total = subtotal + tax |
| TC-CHK-N01 | Missing first name / last name / postal code (3 tests) | Neg | P1 | "Error: First Name / Last Name / Postal Code is required"; user stays on step one |
| TC-CHK-N02 | Cancel on step one | Neg | P2 | Returns to cart with items intact |

## 5. Coverage summary
- Required negatives: locked-out user, invalid credentials, empty fields, unauthorised access, 3 checkout validations, cancel (more than the 2 required).
- 36 tests per browser; 108 across 3 browsers, plus one login setup per browser (3).

## 6. Out of scope (and why)
- Visual/pixel comparison, accessibility audits, performance budgets: separate suites.
- `problem_user` / `error_user` intentional defects: the data and fixtures support adding them as `@known-bug` tests.
- Payment/shipping: SauceDemo has no real payment integration.
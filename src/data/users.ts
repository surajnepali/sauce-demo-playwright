/**
 * Test users. No credential is written in code: every value comes from the env file
 * (`.env.demo` by default) through src/config/env.ts. Specs and the auth setup only ever
 * reference `users.<name>`, so changing a credential never touches a test.
 */
import { credentialsFor, type Credentials } from '../config/env';

export type User = Credentials;

export const users = {
  standard: credentialsFor('STANDARD'),
  problem: credentialsFor('PROBLEM'),
  performanceGlitch: credentialsFor('PERFORMANCE_GLITCH'),
  error: credentialsFor('ERROR'),
  visual: credentialsFor('VISUAL'),
  lockedOut: credentialsFor('LOCKED_OUT'),
} satisfies Record<string, User>;

/** Credentials that do not exist in the app, for the invalid-login negative test. */
export const invalidUser: User = credentialsFor('INVALID');
/**
 * Single place where environment configuration is loaded and validated.
 *
 * Selecting an environment
 * ------------------------
 *   TEST_ENV=qa  ->  loads .env.qa      (default: demo -> .env.demo)
 *   ENV_FILE=path/to/file  overrides the file for any TEST_ENV
 * Use the npm scripts (test:qa, test:uat, ...) so this works the same on Windows, macOS and Linux.
 *
 * Where values come from (highest priority first)
 * -----------------------------------------------
 *   1. Real environment variables: CI secrets/vars, shell exports. Empty values count as "not set".
 *   2. The env file for the selected environment (optional when everything arrives via 1).
 * Missing variables fail the run immediately with ONE message listing all of them.
 *
 * Safety: environments named prod/production/live are refused unless ALLOW_PROD=true.
 *
 * Imported by playwright.config.ts and src/data/users.ts, so it loads in the main process and in
 * every worker, regardless of import order.
 */
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';

// CI passes unset secrets as empty strings; treat them as absent so they cannot shadow the env file.
for (const [key, value] of Object.entries(process.env)) {
  if (value === '') delete process.env[key];
}

const name = (process.env.TEST_ENV ?? 'demo').trim().toLowerCase();

if (!/^[a-z0-9-]+$/.test(name)) {
  throw new Error(`Invalid TEST_ENV "${name}". Use letters, digits and dashes only (e.g. qa, uat, staging).`);
}
if (['prod', 'production', 'live'].includes(name) && process.env.ALLOW_PROD !== 'true') {
  throw new Error(`Refusing to run against "${name}". Set ALLOW_PROD=true only for read-only checks you have approved.`);
}

const envFile = path.resolve(process.cwd(), process.env.ENV_FILE ?? `.env.${name}`);
const fileFound = fs.existsSync(envFile);
if (fileFound) dotenv.config({ path: envFile }); // does not override real environment variables

/** Credential sets expected as <ROLE>_USERNAME / <ROLE>_PASSWORD. Trim this list if an environment lacks a user type. */
export const CREDENTIAL_ROLES = [
  'STANDARD',
  'PROBLEM',
  'PERFORMANCE_GLITCH',
  'ERROR',
  'VISUAL',
  'LOCKED_OUT',
  'INVALID',
] as const;
export type CredentialRole = (typeof CREDENTIAL_ROLES)[number];

const requiredVars = ['BASE_URL', ...CREDENTIAL_ROLES.flatMap((r) => [`${r}_USERNAME`, `${r}_PASSWORD`])];
const missing = requiredVars.filter((v) => !process.env[v]);
if (missing.length) {
  throw new Error(
    `Environment "${name}": missing required variables:\n  - ${missing.join('\n  - ')}\n` +
      (fileFound
        ? `(loaded ${path.basename(envFile)}; add them there or provide them as environment variables)`
        : `(${path.basename(envFile)} not found; copy .env.template to it, or provide them as environment variables)`),
  );
}

export const env = {
  /** Selected environment name, e.g. 'qa'. Shown in the report. */
  name,
  baseUrl: process.env.BASE_URL as string,
  file: fileFound ? envFile : undefined,
};

export interface Credentials {
  username: string;
  password: string;
}

/** Reads <ROLE>_USERNAME and <ROLE>_PASSWORD (already validated above). */
export function credentialsFor(role: CredentialRole): Credentials {
  return {
    username: process.env[`${role}_USERNAME`] as string,
    password: process.env[`${role}_PASSWORD`] as string,
  };
}
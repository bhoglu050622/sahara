#!/usr/bin/env node
/**
 * Print a scrypt$… ADMIN_PASSWORD_HASH for .env.local (never commit real passwords).
 * Usage: node scripts/v4/hash-admin-password.mjs 'your-secret-password'
 */
import { randomBytes, scryptSync } from "node:crypto";

const password = process.argv[2];
if (!password) {
  console.error("Usage: node scripts/v4/hash-admin-password.mjs <password>");
  process.exit(1);
}

const salt = randomBytes(16);
const N = 16384;
const r = 8;
const p = 1;
const hash = scryptSync(password, salt, 32, { N, r, p });
const encoded = `scrypt$${N}$${r}$${p}$${salt.toString("base64")}$${hash.toString("base64")}`;
console.log(encoded);
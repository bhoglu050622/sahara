import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Playwright / e2e artifacts (bundled trace viewer JS is not app source)
    "e2e-report/**",
    "playwright-report/**",
    "test-results/**",
    "e2e-artifacts/**",
    // Vendored third-party browser bundles (motion, MediaPipe wasm loaders)
    "public/shared/vendor/**",
    "public/v4-media/mediapipe/**",
  ]),
]);

export default eslintConfig;

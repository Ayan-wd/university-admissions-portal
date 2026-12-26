import { defineConfig } from "eslint/config";
import next from "eslint-config-next/core-web-vitals";
import ts from "typescript-eslint";
export default defineConfig([
  { ignores: ["**/.next/**", "**/dist/**", "**/next-env.d.ts"] },
  {
    files: ["apps/web/**/*.{ts,tsx,mjs}"],
    extends: [next],
    settings: { next: { rootDir: "apps/web/" } },
  },
  {
    files: ["apps/**/*.ts", "apps/**/*.tsx", "apps/api/**/*.mjs"],
    extends: [ts.configs.recommended],
  },
]);

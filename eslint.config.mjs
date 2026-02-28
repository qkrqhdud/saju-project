import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/app/**/*.{js,jsx,ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/engine/core",
                "@/engine/core/*",
                "@/engine/core/**",
                "@/engine/tables",
                "@/engine/tables/*",
                "@/engine/tables/**",
                "@/engine/utils",
                "@/engine/utils/*",
                "@/engine/utils/**",
                "@/engine/types",
                "@/engine/types/*",
                "@/engine/types/**",
              ],
              message:
                'Use "@/engine" only from src/app to keep UI/Engine boundaries explicit.',
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;

import js from "@eslint/js";
import tseslint from "typescript-eslint";
import nextVitals from "eslint-config-next/core-web-vitals";
import prettier from "eslint-config-prettier";
import globals from "globals";

const webFiles = ["apps/web/**/*.{js,jsx,ts,tsx,mjs}"];

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/.next/**",
      "**/coverage/**",
      "**/playwright-report/**",
      "**/test-results/**",
      "**/next-env.d.ts",
      "prototype/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.node } },
  },
  // Next.js rules apply to the web app only.
  ...nextVitals.map((config) => ({
    ...config,
    files: webFiles,
    settings: { ...config.settings, next: { rootDir: "apps/web" } },
  })),
  {
    files: webFiles,
    languageOptions: { globals: { ...globals.browser } },
  },
  // The engine must stay pure: no React, no DOM, no file system. It runs in a Web Worker
  // and gets its content passed in. Tests may load content from disk.
  {
    files: ["packages/sim-engine/src/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["react", "react-dom", "react/*", "@xyflow/*", "next", "next/*"],
              message: "The engine has no UI.",
            },
            {
              group: ["node:*", "fs", "path", "@lab/content/load"],
              message: "The engine gets content passed in; it never reads files.",
            },
          ],
        },
      ],
    },
  },
  prettier,
);

import js from "@eslint/js";
import globals from "globals";
import tsParser from "@typescript-eslint/parser";
import tsPlugin from "@typescript-eslint/eslint-plugin";

export default [
    js.configs.recommended,
    {
      languageOptions: {
        globals: {
          ...globals.node,
        },
        parserOptions: {
          ecmaVersion: "latest",
          moduleType: "commonjs",
        },
      },
    },
    {
      files: ["test/*.js"],
      languageOptions: {
        globals: {
          ...globals.node,
          ...globals.mocha,
        },
      },
    },
    {
      files: ["**/*.mjs"],
      languageOptions: {
        sourceType: "module",
        ecmaVersion: "latest",
        globals: {
          ...globals.node,
        },
      },
    },
    {
      files: ["**/*.ts", "**/*.d.ts"],
      languageOptions: {
        parser: tsParser,
        sourceType: "module",
        ecmaVersion: "latest",
        globals: {
          ...globals.node,
        },
      },
      plugins: {
        "@typescript-eslint": tsPlugin,
      },
      rules: {
        ...tsPlugin.configs.recommended.rules,
        "@typescript-eslint/no-unused-vars": [
          "error",
          { argsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
        ],
      },
    },
    {
      files: ["**/*.d.ts"],
      rules: {
        "@typescript-eslint/no-explicit-any": "off",
        "@typescript-eslint/no-empty-object-type": "off",
      },
    },
];
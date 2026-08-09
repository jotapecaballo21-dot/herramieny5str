import js from "@eslint/js";
import globals from "globals";

export default [
  {
    ignores: ["jszip.min.js"]
  },
  js.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: {
        ...globals.browser,
        ...globals.node,
        ...globals.webextensions,
        chrome: "readonly"
      }
    },
    rules: {
      "no-unused-vars": ["warn", { "argsIgnorePattern": "^_", "caughtErrors": "none" }],
      "no-undef": "warn",
      "no-empty": "warn",
      "no-useless-assignment": "warn",
      "no-cond-assign": "warn",
      "no-fallthrough": "warn",
      "no-regex-spaces": "off"
    }
  }
];

import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  { rules: { "@typescript-eslint/no-explicit-any": "error" } },
  {
    // plain browser script, not covered by TypeScript's DOM types; only the globals it uses
    files: ["public/theme-init.js"],
    languageOptions: { globals: { document: "readonly", localStorage: "readonly" } },
  },
);

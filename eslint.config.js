import js from "@eslint/js";

export default [
  { ignores: ["dist/**", "public/data/**", "outputs/**", ".venv/**"] },
  js.configs.recommended,
  {
    files: ["src/**/*.js", "scripts/**/*.mjs", "tests/**/*.js"],
    languageOptions: { globals: { document: "readonly", window: "readonly", fetch: "readonly", URL: "readonly", console: "readonly", process: "readonly" } }
  }
];

export const PROCESSED = "data-remiss-hl";
export const THEME = "github-dark";

export type Lang =
  | "javascript"
  | "typescript"
  | "json"
  | "python"
  | "bash"
  | "html"
  | "css"
  | "sql"
  | "go"
  | "rust";

export const LANG_ALIASES: Record<string, Lang> = {
  js: "javascript",
  jsx: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  javascript: "javascript",
  ts: "typescript",
  tsx: "typescript",
  typescript: "typescript",
  json: "json",
  json5: "json",
  py: "python",
  python: "python",
  sh: "bash",
  shell: "bash",
  zsh: "bash",
  bash: "bash",
  html: "html",
  htm: "html",
  xml: "html",
  css: "css",
  sql: "sql",
  go: "go",
  golang: "go",
  rs: "rust",
  rust: "rust",
};

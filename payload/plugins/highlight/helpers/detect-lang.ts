import type { Lang } from "./constants";

export function detectLang(code: string): Lang | "text" {
  const s = code.trim();
  if (/^\s*[{[]/.test(s) && /[}\]]\s*$/.test(s)) {
    try {
      JSON.parse(s);
      return "json";
    } catch {
      /* fall through */
    }
  }
  if (/^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP)\b/i.test(s)) return "sql";
  if (/^\s*(#!.*\b(bash|sh)\b|\$ |sudo |apt |brew |npm |bun |git )/m.test(s)) return "bash";
  if (/^\s*(def |class )\w+.*:\s*$/m.test(s) || /\b(import \w+|from \w+ import)\b/.test(s))
    return "python";
  if (/\bfunc\b|\bpackage main\b|fmt\.Print/.test(s)) return "go";
  if (/\bfn \w+|let mut |println!/.test(s)) return "rust";
  if (
    /:\s*(string|number|boolean|any|void|unknown)\b|interface \w+|\btype \w+\s*=|<[A-Z]\w*>/.test(s)
  )
    return "typescript";
  if (
    /\b(const|let|var|function|=>|class|return|await|async|new )\b/.test(s) ||
    /\b(console|document|window|JSON|Math|Object|Array|Promise)\.\w+/.test(s) ||
    /\b\w+\([^)]*\)\s*;?\s*$/.test(s)
  )
    return "javascript";
  if (/<\/?[a-z][\s\S]*>/i.test(s)) return "html";
  if (/[.#][\w-]+\s*\{[\s\S]*\}/.test(s)) return "css";
  return "text";
}

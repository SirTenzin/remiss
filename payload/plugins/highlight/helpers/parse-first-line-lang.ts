import { LANG_ALIASES, type Lang } from "./constants";

export function parseFirstLineLang(text: string): { lang: Lang; code: string } | null {
  const nl = text.indexOf("\n");
  if (nl === -1) return null;
  const first = text.slice(0, nl).trim();
  if (!first || first.length > 12 || /\s/.test(first)) return null;
  if (!/^[a-zA-Z0-9+#-]+$/.test(first)) return null;
  const lang = LANG_ALIASES[first.toLowerCase()];
  if (!lang) return null;
  return { lang, code: text.slice(nl + 1) };
}

import { PROCESSED, THEME, type Lang } from "./constants";
import { detectLang } from "./detect-lang";
import { getHighlighter } from "./highlighter";
import { parseFirstLineLang } from "./parse-first-line-lang";

export async function highlightOne(pre: HTMLElement, highlighted: { count: number }) {
  if (pre.getAttribute(PROCESSED) != null) return;
  pre.setAttribute(PROCESSED, "pending");

  const text = pre.textContent ?? "";
  if (!text.trim()) {
    pre.setAttribute(PROCESSED, "empty");
    return;
  }

  try {
    const hl = await getHighlighter();
    const explicit = parseFirstLineLang(text);
    const lang: Lang | "text" = explicit ? explicit.lang : detectLang(text);
    const codeToRender = explicit ? explicit.code : text;

    const html = hl.codeToHtml(codeToRender, {
      lang: lang === "text" ? "text" : lang,
      theme: THEME,
    });

    const wrapper = document.createElement("div");
    wrapper.className = "remiss-shiki";
    wrapper.innerHTML = html;
    const shikiPre = wrapper.querySelector("pre");
    if (shikiPre) {
      shikiPre.setAttribute("data-remiss-lang", lang);
      shikiPre.setAttribute("data-remiss-source", explicit ? "ext" : "auto");
      pre.replaceChildren(wrapper);
      pre.setAttribute(PROCESSED, lang);
      highlighted.count++;
    } else {
      pre.setAttribute(PROCESSED, "nohtml");
    }
  } catch (e) {
    pre.setAttribute(PROCESSED, "error");
    console.error("[remiss:highlight]", "highlight failed", e);
  }
}

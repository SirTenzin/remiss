import { createHighlighterCore, type HighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import githubDark from "shiki/themes/github-dark.mjs";
import langJs from "shiki/langs/javascript.mjs";
import langTs from "shiki/langs/typescript.mjs";
import langJson from "shiki/langs/json.mjs";
import langPython from "shiki/langs/python.mjs";
import langBash from "shiki/langs/bash.mjs";
import langHtml from "shiki/langs/html.mjs";
import langCss from "shiki/langs/css.mjs";
import langSql from "shiki/langs/sql.mjs";
import langGo from "shiki/langs/go.mjs";
import langRust from "shiki/langs/rust.mjs";

let hlPromise: Promise<HighlighterCore> | null = null;

export function getHighlighter(): Promise<HighlighterCore> {
  if (!hlPromise) {
    hlPromise = createHighlighterCore({
      themes: [githubDark],
      langs: [
        langJs,
        langTs,
        langJson,
        langPython,
        langBash,
        langHtml,
        langCss,
        langSql,
        langGo,
        langRust,
      ],
      engine: createJavaScriptRegexEngine(),
    });
  }
  return hlPromise;
}

export function resetHighlighter() {
  hlPromise = null;
}

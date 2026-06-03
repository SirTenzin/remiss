/// <reference lib="dom" />
import type { Plugin, PluginContext } from "../../types";
import { clearProcessedMarkers } from "./helpers/clear-processed-markers";
import { highlightOne } from "./helpers/highlight-one";
import { resetHighlighter } from "./helpers/highlighter";
import { scan } from "./helpers/scan";
import { SHIKI_STYLES } from "./helpers/styles";

const plugin: Plugin = {
  name: "highlight",
  version: "0.2.0",

  async setup(ctx: PluginContext) {
    const stats = { count: 0 };

    ctx.onDispose(() => {
      resetHighlighter();
      clearProcessedMarkers();
    });

    ctx.addStyle(SHIKI_STYLES, "remiss-shiki-style");
    scan(document, stats);

    ctx.observe(
      document.body,
      { childList: true, subtree: true },
      (mutations) => {
        for (const m of mutations) {
          m.addedNodes.forEach((n) => {
            if (n.nodeType !== 1) return;
            const el = n as HTMLElement;
            if (el.matches?.("pre.c-mrkdwn__pre")) void highlightOne(el, stats);
            else scan(el, stats);
          });
        }
      },
    );

    ctx.log(`shiki ready (${stats.count} blocks highlighted)`);
  },
};

export default plugin;

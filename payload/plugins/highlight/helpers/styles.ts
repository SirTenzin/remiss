export const SHIKI_STYLES = `
  pre.c-mrkdwn__pre .remiss-shiki pre.shiki {
    margin: 0;
    padding: 8px 10px;
    border-radius: 6px;
    overflow-x: auto;
    font-size: 12px;
    line-height: 1.5;
    tab-size: 2;
  }
  pre.c-mrkdwn__pre .remiss-shiki pre.shiki code { font-family: Monaco, Menlo, monospace; }
  pre.c-mrkdwn__pre[data-remiss-hl]:not([data-remiss-hl="pending"]) { border: none; background: transparent; }
`;

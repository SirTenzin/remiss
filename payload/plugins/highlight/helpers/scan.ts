import { highlightOne } from "./highlight-one";

export function scan(root: ParentNode, highlighted: { count: number }) {
  root.querySelectorAll<HTMLElement>("pre.c-mrkdwn__pre").forEach((pre) => {
    void highlightOne(pre, highlighted);
  });
}

import { PROCESSED } from "./constants";

export function clearProcessedMarkers(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>(`pre.c-mrkdwn__pre[${PROCESSED}]`).forEach((pre) => {
    pre.removeAttribute(PROCESSED);
  });
}

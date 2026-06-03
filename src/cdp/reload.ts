import type { CdpSession } from "./session";

/** Hard reload Slack's renderer. The persistent on-new-document script re-runs. */
export async function hardReloadSlack(session: CdpSession): Promise<void> {
  await session.send("Page.reload", { ignoreCache: true });
}

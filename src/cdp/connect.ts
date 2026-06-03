import { portIsLive, waitForPageTarget } from "./targets";
import { launchSlack } from "./launch";
import { quitSlack } from "./slack-process";
import { CdpSession } from "./session";

export interface SlackConnection {
  session: CdpSession;
  title: string;
  /** True when we attached to an already-running Slack (vs. launching it). */
  attached: boolean;
}

export interface ConnectOptions {
  /**
   * When the debug port is down: quit Slack and relaunch with CDP enabled.
   * Used by `dev` so one command always ends up with an injectable session.
   */
  restartIfNoCdp?: boolean;
}

/**
 * Launch or attach to Slack, wait for a page target, and open a CDP session.
 */
export async function connectToSlack(options?: ConnectOptions): Promise<SlackConnection> {
  let attached = false;
  if (await portIsLive()) {
    console.log("[remiss] Debug port already live — attaching to running Slack.");
    attached = true;
  } else if (options?.restartIfNoCdp) {
    await quitSlack();
    launchSlack();
  } else {
    launchSlack();
  }

  console.log("[remiss] Waiting for Slack's page target ...");
  const target = await waitForPageTarget();
  const label = target.title || target.url;
  console.log(`[remiss] Attached: "${label}"`);

  const wsUrl = target.webSocketDebuggerUrl;
  if (!wsUrl) throw new Error("Page target has no webSocketDebuggerUrl");
  const session = new CdpSession(wsUrl);
  await session.open();
  return { session, title: label, attached };
}

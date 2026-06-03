import { launchSlack } from "./cdp/launch";
import { DEBUG_PORT } from "./cdp/targets";

/**
 * Launch Slack with a remote debugging port so you can attach
 * Chrome DevTools and poke at the live DOM / React tree.
 *
 * Open http://localhost:9222 in a Chromium browser after this runs.
 */
export function inspect() {
  const child = launchSlack();
  if (!child) return;

  console.log(`[remiss] Slack launched (pid ${child.pid}).`);
  console.log(`[remiss] Open this in a Chromium browser to inspect:`);
  console.log(`[remiss]   http://localhost:${DEBUG_PORT}`);
  console.log(`[remiss] Tip: quit any running Slack first, or the flag is ignored.`);
}

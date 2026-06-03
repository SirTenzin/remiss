import { watch } from "node:fs";
import { join } from "node:path";
import { buildPayload } from "./build";
import { connectToSlack } from "./cdp/connect";
import { injectPayload, resetInjectState } from "./cdp/inject";
import { hardReloadSlack } from "./cdp/reload";
import type { CdpSession } from "./cdp/session";
import { attachRendererConsoleBridge } from "./dev/console-bridge";
import { listenForKeys } from "./dev/keypress";
import { logDevError, logInjectFailure } from "./dev/log-error";

const PAYLOAD_ROOT = join(import.meta.dir, "..", "payload");
const DEBOUNCE_MS = 100;
const MIN_PAYLOAD_KB = 50;

let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let rebuilding = false;

function assertBundleSize(code: string) {
  const kb = code.length / 1024;
  if (kb < MIN_PAYLOAD_KB) {
    throw new Error(
      `Bundled payload is only ${kb.toFixed(1)} KB (expected >= ${MIN_PAYLOAD_KB} KB). ` +
        "Plugins may be missing from the manifest — check payload/plugins.manifest.ts",
    );
  }
}

async function hotReload(session: CdpSession) {
  if (rebuilding) return;
  rebuilding = true;
  try {
    const code = await buildPayload();
    assertBundleSize(code);
    const result = await injectPayload(session, code);
    if (result.ok) {
      console.log("[remiss] Hot reload applied.");
    } else {
      logInjectFailure("Hot reload inject error", result.error, result.details);
    }
  } catch (e) {
    logDevError("Hot reload failed", e);
  } finally {
    rebuilding = false;
  }
}

async function hardReload(session: CdpSession) {
  try {
    await hardReloadSlack(session);
    console.log("[remiss] Hard reloaded Slack.");
  } catch (e) {
    logDevError("Hard reload failed", e);
  }
}

function scheduleHotReload(session: CdpSession) {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    void hotReload(session);
  }, DEBOUNCE_MS);
}

/**
 * One-stop dev: quit/relaunch Slack if CDP is down, inject bundle, watch for HMR.
 */
export async function dev() {
  console.log(
    "[remiss] Dev — build, ensure Slack + CDP, inject, watch for changes",
  );

  let code: string;
  try {
    code = await buildPayload();
    assertBundleSize(code);
  } catch (e) {
    logDevError("Initial build failed", e);
    process.exit(1);
  }

  const { session, title, attached } = await connectToSlack({ restartIfNoCdp: true });
  const detachConsole = await attachRendererConsoleBridge(session);

  const initial = await injectPayload(session, code);
  if (!initial.ok) {
    logInjectFailure("Initial inject failed", initial.error, initial.details);
    detachConsole();
    resetInjectState();
    session.close();
    process.exit(1);
  }

  console.log(
    `[remiss] Injected into "${title}". Watching ${PAYLOAD_ROOT} for hot reload.`,
  );
  console.log("[remiss] Press 'r' to hard reload Slack. Ctrl+C to stop (Slack keeps running).");

  let shuttingDown = false;

  let stopKeys = () => {};

  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    if (debounceTimer) clearTimeout(debounceTimer);
    stopKeys();
    detachConsole();
    resetInjectState();
    session.close();
    console.log("\n[remiss] Dev session closed.");
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  stopKeys = listenForKeys({ r: () => void hardReload(session) }, shutdown);

  // When run under `bun --watch`, editing dev.ts / src restarts this process.
  // On restart we re-attach to the live Slack, so hard reload to apply changes.
  if (attached) {
    await hardReload(session);
  }

  watch(PAYLOAD_ROOT, { recursive: true }, (_event, filename) => {
    if (shuttingDown || !filename) return;
    if (!/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(filename)) return;
    if (filename.endsWith("plugins.manifest.ts")) return;
    console.log(`[remiss] Change: ${filename}`);
    scheduleHotReload(session);
  });
}

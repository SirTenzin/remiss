import { buildPayload } from "./build";
import { connectToSlack } from "./cdp/connect";
import { injectPayload, resetInjectState } from "./cdp/inject";
import { isSlackRunning } from "./cdp/slack-process";
import { portIsLive } from "./cdp/targets";

const POLL_MS = 2_000;

export async function runAgent(): Promise<void> {
  console.log("[remiss] Agent starting — ensuring Slack launches with CDP.");

  const payload = await buildPayload();
  const { session, title } = await connectToSlack({ restartIfNoCdp: true });

  const shutdown = () => {
    resetInjectState();
    session.close();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  try {
    const result = await injectPayload(session, payload);
    if (!result.ok) {
      console.error("[remiss] Injection failed:", result.error);
      process.exitCode = 1;
      return;
    }

    console.log(`[remiss] Injected into "${title}". Agent will idle until Slack exits.`);

    while ((await isSlackRunning()) && (await portIsLive())) {
      await Bun.sleep(POLL_MS);
    }

    console.log("[remiss] Slack exited. Agent stopping.");
  } finally {
    resetInjectState();
    session.close();
  }
}

if (import.meta.main) {
  await runAgent();
}

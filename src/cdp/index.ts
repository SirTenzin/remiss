import { connectToSlack } from "./connect";
import { injectPayload, resetInjectState } from "./inject";
import { logInjectFailure } from "../dev/log-error";
import { buildPayload } from "../build";

/**
 * One-shot CDP inject: build payload, connect, inject, disconnect.
 */
export async function cdp() {
  const payload = await buildPayload();
  const { session } = await connectToSlack();

  try {
    const result = await injectPayload(session, payload);
    if (!result.ok) {
      logInjectFailure("Inject error", result.error, result.details);
    } else {
      console.log("[remiss] Payload injected live (re-applies on Slack reload).");
    }
  } finally {
    resetInjectState();
    session.close();
  }
}

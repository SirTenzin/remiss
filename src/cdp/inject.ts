import type { CdpSession } from "./session";

let persistentScriptId: string | undefined;

export interface InjectResult {
  ok: boolean;
  error?: string;
  details?: unknown;
}

interface CdpExceptionDetails {
  text?: string;
  exception?: { description?: string; value?: unknown };
  stackTrace?: {
    callFrames?: Array<{
      functionName?: string;
      url?: string;
      lineNumber?: number;
      columnNumber?: number;
    }>;
  };
  lineNumber?: number;
  columnNumber?: number;
  url?: string;
}

interface EvaluateResult {
  exceptionDetails?: CdpExceptionDetails;
  result?: { type?: string; value?: unknown; description?: string };
}

/** Format CDP Runtime exceptionDetails for logging. */
export function formatCdpException(details: CdpExceptionDetails): string {
  const lines: string[] = [];

  if (details.text) lines.push(details.text);
  if (details.exception?.description && details.exception.description !== details.text) {
    lines.push(details.exception.description);
  }
  if (details.exception?.value != null) {
    lines.push(`value: ${JSON.stringify(details.exception.value)}`);
  }
  if (details.url != null && details.lineNumber != null) {
    lines.push(
      `at ${details.url}:${details.lineNumber}:${details.columnNumber ?? 0}`,
    );
  }
  const frames = details.stackTrace?.callFrames ?? [];
  for (const f of frames) {
    lines.push(
      `  at ${f.functionName ?? "(anonymous)"} (${f.url ?? "?"}:${f.lineNumber ?? "?"}:${f.columnNumber ?? "?"})`,
    );
  }

  return lines.length > 0 ? lines.join("\n") : JSON.stringify(details, null, 2);
}

/**
 * Inject renderer payload via CDP. Replaces any prior
 * Page.addScriptToEvaluateOnNewDocument hook on hot reload.
 */
export async function injectPayload(session: CdpSession, source: string): Promise<InjectResult> {
  await session.send("Page.enable");
  await session.send("Runtime.enable");

  if (persistentScriptId != null) {
    try {
      await session.send("Page.removeScriptToEvaluateOnNewDocument", {
        identifier: persistentScriptId,
      });
    } catch {
      /* script may already be gone after navigation */
    }
    persistentScriptId = undefined;
  }

  const addResult = (await session.send("Page.addScriptToEvaluateOnNewDocument", {
    source,
  })) as { identifier?: string };
  if (addResult?.identifier) persistentScriptId = addResult.identifier;

  const res = (await session.send("Runtime.evaluate", {
    expression: source,
    awaitPromise: true,
    returnByValue: true,
  })) as EvaluateResult;

  if (res?.exceptionDetails) {
    return {
      ok: false,
      error: formatCdpException(res.exceptionDetails),
      details: res.exceptionDetails,
    };
  }
  return { ok: true };
}

/** Reset tracked script id (e.g. when session is closed). */
export function resetInjectState() {
  persistentScriptId = undefined;
}

/** Log full errors in dev (build failures, inject failures, uncaught). */
export function logDevError(label: string, err: unknown, extra?: Record<string, unknown>) {
  console.error(`[remiss] ${label}`);
  if (extra && Object.keys(extra).length > 0) {
    console.error(JSON.stringify(extra, null, 2));
  }
  if (err instanceof Error) {
    console.error(err.stack ?? err.message);
    if (err.cause) console.error("Caused by:", err.cause);
  } else if (typeof err === "string") {
    console.error(err);
  } else {
    console.error(err);
  }
}

export function logInjectFailure(label: string, error?: string, details?: unknown) {
  console.error(`[remiss] ${label}`);
  if (error) console.error(error);
  if (details) console.error(JSON.stringify(details, null, 2));
}

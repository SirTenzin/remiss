type KeyHandlers = Record<string, () => void>;

/**
 * Listen for single key presses in the dev terminal. Returns a cleanup fn.
 * Raw mode disables the default Ctrl+C signal, so we handle it explicitly.
 */
export function listenForKeys(handlers: KeyHandlers, onExit: () => void): () => void {
  const stdin = process.stdin;
  if (!stdin.isTTY) return () => {};

  stdin.setRawMode(true);
  stdin.resume();
  stdin.setEncoding("utf8");

  const onData = (key: string) => {
    if (key === "\u0003" || key === "\u0004") {
      onExit();
      return;
    }
    const handler = handlers[key.toLowerCase()];
    if (handler) handler();
  };

  stdin.on("data", onData);

  return () => {
    stdin.off("data", onData);
    if (stdin.isTTY) stdin.setRawMode(false);
    stdin.pause();
  };
}

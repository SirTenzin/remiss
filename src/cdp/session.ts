type CdpEventHandler = (params: Record<string, unknown>) => void;

/** Minimal CDP-over-WebSocket client using Bun's native WebSocket. */
export class CdpSession {
  private ws: WebSocket;
  private nextId = 1;
  private pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: unknown) => void }>();
  private eventHandlers = new Map<string, Set<CdpEventHandler>>();
  private ready: Promise<void>;

  constructor(wsUrl: string) {
    this.ws = new WebSocket(wsUrl);
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener("open", () => resolve(), { once: true });
      this.ws.addEventListener("error", (e) => reject(e), { once: true });
    });
    this.ws.addEventListener("message", (ev) => {
      let msg: {
        id?: number;
        method?: string;
        params?: Record<string, unknown>;
        error?: { message?: string };
        result?: unknown;
      };
      try {
        msg = JSON.parse(typeof ev.data === "string" ? ev.data : "");
      } catch {
        return;
      }

      if (msg.method) {
        const handlers = this.eventHandlers.get(msg.method);
        if (handlers && msg.params) {
          for (const h of handlers) h(msg.params);
        }
        return;
      }

      if (msg.id != null && this.pending.has(msg.id)) {
        const pending = this.pending.get(msg.id);
        if (!pending) return;
        const { resolve, reject } = pending;
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message ?? JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }

  async open() {
    await this.ready;
  }

  on(method: string, handler: CdpEventHandler): () => void {
    let set = this.eventHandlers.get(method);
    if (!set) {
      set = new Set();
      this.eventHandlers.set(method, set);
    }
    set.add(handler);
    return () => set.delete(handler);
  }

  send(method: string, params?: Record<string, unknown>): Promise<unknown> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params: params ?? {} }));
    });
  }

  close() {
    this.ws.close();
    this.eventHandlers.clear();
  }
}

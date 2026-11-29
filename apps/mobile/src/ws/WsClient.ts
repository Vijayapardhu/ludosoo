/**
 * Sprint 3.3/5.3 — WebSocket client for the authoritative game server.
 * Connects to ws://<host>:<port>/ws, authenticates with Firebase ID token,
 * and exposes send/onMessage for room + gameplay actions.
 * Server is authoritative: client never chooses dice, moves, or results.
 * Sprint 5.3: adds stale-state detection (no messages received for threshold).
 */

export type WsMessageHandler = (data: string) => void;

export interface WsClient {
  connect: (url: string) => Promise<void>;
  disconnect: () => void;
  send: (payload: unknown) => void;
  onMessage: (handler: WsMessageHandler) => void;
  onStaleStateChange: (handler: (isStale: boolean) => void) => void;
  isConnected: () => boolean;
  isStale: () => boolean;
}

let socket: WebSocket | null = null;
let handlers: WsMessageHandler[] = [];
let staleHandlers: ((isStale: boolean) => void)[] = [];
let connected = false;
let lastMessageTime: number | null = null;
let staleTimer: ReturnType<typeof setTimeout> | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

// Threshold (ms) after which the connection is considered stale.
const STALE_THRESHOLD_MS = 10000;

function notifyStaleState(): void {
  const isStale = Date.now() - (lastMessageTime ?? 0) > STALE_THRESHOLD_MS;
  for (const h of staleHandlers) h(isStale);
}

export const WsClient: WsClient = {
  connect: async (url: string): Promise<void> => {
    if (socket?.readyState === WebSocket.OPEN) return;
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(url);
      socket = ws;
      ws.onopen = () => {
        connected = true;
        lastMessageTime = Date.now();
        resolve();
      };
      ws.onmessage = (event: MessageEvent) => {
        const data = typeof event.data === "string" ? event.data : "";
        lastMessageTime = Date.now();
        notifyStaleState();
        for (const h of handlers) h(data);
      };
      ws.onclose = () => {
        connected = false;
        socket = null;
        notifyStaleState();
        // auto-reconnect after 3s
        reconnectTimer = setTimeout(() => {
          void WsClient.connect(url).catch(() => {});
        }, 3000);
      };
      ws.onerror = () => {
        reject(new Error("WebSocket connection error"));
        notifyStaleState();
      };
    });
  },

  disconnect: () => {
    if (reconnectTimer) clearTimeout(reconnectTimer);
    if (staleTimer) clearTimeout(staleTimer);
    if (socket) {
      socket.close();
      socket = null;
    }
    connected = false;
    lastMessageTime = null;
    handlers = [];
    staleHandlers = [];
    notifyStaleState();
  },

  send: (payload: unknown): void => {
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(payload));
    } else {
      throw new Error("WebSocket not connected");
    }
  },

  onMessage: (handler: WsMessageHandler): void => {
    handlers.push(handler);
  },

  onStaleStateChange: (handler: (isStale: boolean) => void): void => {
    staleHandlers.push(handler);
    // Notify immediately with current state.
    handler(Date.now() - (lastMessageTime ?? 0) > STALE_THRESHOLD_MS);
  },

  isConnected: () => connected,

  isStale: () => {
    if (!connected || lastMessageTime === null) return true;
    return Date.now() - lastMessageTime > STALE_THRESHOLD_MS;
  },
};

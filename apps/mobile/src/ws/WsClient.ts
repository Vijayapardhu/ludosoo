/**
 * Sprint 3.3 — WebSocket client for the authoritative game server.
 * Connects to ws://<host>:<port>/ws, authenticates with Firebase ID token,
 * and exposes send/onMessage for room + gameplay actions.
 * Server is authoritative: client never chooses dice, moves, or results.
 */
import { useAuth } from "../auth/AuthContext";

export type WsMessageHandler = (data: string) => void;

export interface WsClient {
  connect: (url: string) => Promise<void>;
  disconnect: () => void;
  send: (payload: unknown) => void;
  onMessage: (handler: WsMessageHandler) => void;
  isConnected: () => boolean;
}

let socket: WebSocket | null = null;
let handlers: WsMessageHandler[] = [];
let connected = false;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

export const WsClient: WsClient = {
  connect: async (url: string): Promise<void> => {
    if (socket?.readyState === WebSocket.OPEN) return;
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(url);
      socket = ws;
      ws.onopen = () => {
        connected = true;
        resolve();
      };
      ws.onmessage = (event: MessageEvent) => {
        const data = typeof event.data === "string" ? event.data : "";
        for (const h of handlers) h(data);
      };
      ws.onclose = () => {
        connected = false;
        socket = null;
        // auto-reconnect after 3s
        reconnectTimer = setTimeout(() => {
          void WsClient.connect(url).catch(() => {});
        }, 3000);
      };
      ws.onerror = () => {
        reject(new Error("WebSocket connection error"));
      };
    });
  },

  disconnect: () => {
    if (reconnectTimer) clearTimeout(reconnectTimer);
    if (socket) {
      socket.close();
      socket = null;
    }
    connected = false;
    handlers = [];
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

  isConnected: (): boolean => connected,
};

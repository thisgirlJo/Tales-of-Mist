"use client";

import { useEffect } from "react";

import { tokenStorage } from "@/services/api";
import { API_URL } from "@/lib/constants";
import type { Notification } from "@/types/notification";

/**
 * Subscribe to incoming notifications via WebSocket.
 * Falls back gracefully if the connection cannot be established.
 */
export function useNotificationsSocket(onMessage: (n: Notification) => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const token = tokenStorage.getAccess();
    if (!token) return;

    // Convert http(s)://host/api/v1 → ws(s)://host/ws/notifications/?token=...
    const httpBase = API_URL.replace(/\/api\/v1\/?$/, "");
    const wsUrl =
      httpBase.replace(/^http/, "ws") + `/ws/notifications/?token=${token}`;

    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let attempts = 0;

    const connect = () => {
      try {
        socket = new WebSocket(wsUrl);
      } catch {
        return;
      }

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as Notification;
          onMessage(data);
        } catch {
          /* ignore malformed payloads */
        }
      };

      socket.onclose = () => {
        if (attempts < 5) {
          attempts++;
          reconnectTimer = setTimeout(connect, Math.min(30_000, 1000 * 2 ** attempts));
        }
      };

      socket.onerror = () => socket?.close();
    };

    connect();

    return () => {
      if (reconnectTimer) clearTimeout(reconnectTimer);
      socket?.close();
    };
  }, [enabled, onMessage]);
}

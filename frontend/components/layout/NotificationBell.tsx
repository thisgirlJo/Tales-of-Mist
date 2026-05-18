"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";

import { notificationsService } from "@/services/notifications.service";
import { useNotificationsSocket } from "@/hooks/useNotificationsSocket";
import { useAuthStore } from "@/store/auth.store";
import { Button } from "@/components/ui/Button";
import { cn } from "@/utils/cn";
import { timeAgo } from "@/utils/format";
import type { Notification } from "@/types/notification";

export function NotificationBell() {
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { data } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => notificationsService.list(),
    enabled: !!user,
    refetchInterval: 60_000, // poll every minute as a safety net
  });

  const unreadCount = data?.results.filter((n) => !n.is_read).length ?? 0;

  const handleIncoming = useCallback(
    (n: Notification) => {
      // Push the new notification onto the cached list
      qc.setQueryData<typeof data>(["notifications"], (prev) => {
        if (!prev) return prev;
        return { ...prev, results: [n, ...prev.results], count: prev.count + 1 };
      });
    },
    [qc]
  );

  useNotificationsSocket(handleIncoming, !!user);

  const markAllMutation = useMutation({
    mutationFn: () => notificationsService.markAllRead(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const markOneMutation = useMutation({
    mutationFn: (id: string) => notificationsService.markRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  if (!user) return null;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Notifications"
        className="relative inline-flex items-center justify-center size-9 rounded-md hover:bg-zinc-900 transition"
      >
        <Bell className="size-4" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-[10px] font-semibold text-white grid place-items-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 w-80 max-h-96 overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-950 shadow-xl">
          <div className="flex items-center justify-between p-3 border-b border-zinc-800">
            <h3 className="text-sm font-semibold">Notifications</h3>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => markAllMutation.mutate()}
                isLoading={markAllMutation.isPending}
              >
                <CheckCheck className="size-3.5" /> All read
              </Button>
            )}
          </div>

          <div className="divide-y divide-zinc-800">
            {data?.results.length === 0 && (
              <p className="text-sm text-zinc-500 p-6 text-center">You&apos;re all caught up!</p>
            )}
            {data?.results.slice(0, 20).map((n) => (
              <Link
                key={n.id}
                href={n.url || "#"}
                onClick={() => {
                  if (!n.is_read) markOneMutation.mutate(n.id);
                  setOpen(false);
                }}
                className={cn(
                  "block p-3 hover:bg-zinc-900 transition",
                  !n.is_read && "bg-indigo-950/30"
                )}
              >
                <p className="text-sm font-medium line-clamp-1">{n.title}</p>
                {n.body && <p className="text-xs text-zinc-400 line-clamp-2 mt-0.5">{n.body}</p>}
                <p className="text-xs text-zinc-600 mt-1">{timeAgo(n.created_at)}</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

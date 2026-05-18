"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Users, BookOpen, FileText, DollarSign, Flag, Activity } from "lucide-react";
import { toast } from "sonner";

import { adminService, type AdminReport } from "@/services/admin.service";
import { Button } from "@/components/ui/Button";
import { compactNumber, timeAgo } from "@/utils/format";
import { cn } from "@/utils/cn";

export default function AdminPage() {
  const [tab, setTab] = useState<"overview" | "reports">("overview");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Admin</h1>

      <div className="flex gap-2 border-b border-zinc-800 -mx-4 px-4">
        {(["overview", "reports"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              "px-4 py-2 text-sm rounded-t-md border-b-2 capitalize transition",
              tab === t ? "border-indigo-500 text-zinc-100" : "border-transparent text-zinc-400 hover:text-zinc-200"
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "overview" ? <OverviewTab /> : <ReportsTab />}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub }: { icon: typeof Users; label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-5">
      <div className="flex items-center gap-2 text-zinc-400 text-sm mb-2">
        <Icon className="size-4 text-indigo-400" />
        {label}
      </div>
      <p className="text-2xl font-bold">{value}</p>
      {sub && <p className="text-xs text-zinc-500 mt-1">{sub}</p>}
    </div>
  );
}

function OverviewTab() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: () => adminService.stats(),
  });

  if (isLoading) return <p className="text-zinc-500 text-sm">Loading…</p>;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon={Users} label="Users" value={compactNumber(data.users.total)} sub={`+${data.users.new_24h} today, +${data.users.new_30d} in 30d`} />
        <StatCard icon={BookOpen} label="Novels" value={compactNumber(data.novels.total)} sub={`${data.novels.featured} featured · ${data.novels.premium} premium`} />
        <StatCard icon={FileText} label="Chapters" value={compactNumber(data.chapters.total)} sub={`${data.chapters.premium} premium`} />
        <StatCard icon={DollarSign} label="Revenue" value={`$${(data.revenue.total_cents / 100).toFixed(2)}`} sub={`${data.revenue.transactions_30d} transactions in 30d`} />
        <StatCard icon={Activity} label="Total views" value={compactNumber(data.novels.total_views)} />
        <StatCard icon={Flag} label="Pending reports" value={data.reports.pending} />
      </section>

      <section className="grid md:grid-cols-2 gap-4">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-5">
          <h3 className="text-sm font-medium mb-3">Users by role</h3>
          <ul className="space-y-1.5 text-sm">
            {data.users.by_role.map((r) => (
              <li key={r.role} className="flex justify-between">
                <span className="capitalize text-zinc-300">{r.role}</span>
                <span className="text-zinc-500">{r.count}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-5">
          <h3 className="text-sm font-medium mb-3">Novels by status</h3>
          <ul className="space-y-1.5 text-sm">
            {data.novels.by_status.map((s) => (
              <li key={s.status} className="flex justify-between">
                <span className="capitalize text-zinc-300">{s.status}</span>
                <span className="text-zinc-500">{s.count}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

function ReportsTab() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-reports"],
    queryFn: () => adminService.listReports("pending"),
  });

  const resolveMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "resolved" | "dismissed" }) =>
      adminService.resolveReport(id, status),
    onSuccess: () => {
      toast.success("Report updated");
      qc.invalidateQueries({ queryKey: ["admin-reports"] });
      qc.invalidateQueries({ queryKey: ["admin-stats"] });
    },
  });

  if (isLoading) return <p className="text-zinc-500 text-sm">Loading…</p>;

  if (!data || data.results.length === 0) {
    return <p className="text-zinc-500 text-sm">No pending reports.</p>;
  }

  return (
    <div className="space-y-2">
      {data.results.map((r: AdminReport) => (
        <div key={r.id} className="rounded-md border border-zinc-800 bg-zinc-900 p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1 min-w-0 flex-1">
            <p className="text-sm font-medium">
              <span className="capitalize text-rose-400">{r.reason}</span>
              <span className="text-zinc-500"> · {r.content_type}</span>
            </p>
            <p className="text-xs text-zinc-500">{timeAgo(r.created_at)} · target {r.content_id.slice(0, 8)}…</p>
            {r.description && <p className="text-sm text-zinc-300 line-clamp-2">{r.description}</p>}
          </div>
          <div className="flex gap-2 shrink-0">
            <Button size="sm" onClick={() => resolveMutation.mutate({ id: r.id, status: "resolved" })} isLoading={resolveMutation.isPending}>
              Resolve
            </Button>
            <Button size="sm" variant="ghost" onClick={() => resolveMutation.mutate({ id: r.id, status: "dismissed" })}>
              Dismiss
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { BookOpen, Plus, ArrowLeft } from "lucide-react";

import { Navbar } from "@/components/layout/Navbar";
import { useAuthStore } from "@/store/auth.store";
import { cn } from "@/utils/cn";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isHydrated } = useAuthStore();

  useEffect(() => {
    if (isHydrated && !user) {
      router.replace("/login");
    } else if (isHydrated && user && !["author", "translator", "admin"].includes(user.role)) {
      router.replace("/");
    }
  }, [isHydrated, user, router]);

  if (!isHydrated || !user) return null;

  const navItems = [
    { href: "/dashboard/novels", label: "My Novels", icon: BookOpen },
    { href: "/dashboard/novels/new", label: "New Novel", icon: Plus },
  ];

  return (
    <>
      <Navbar />
      <div className="flex-1 mx-auto max-w-6xl w-full px-4 py-6 grid md:grid-cols-[200px_1fr] gap-6">
        <aside className="space-y-1">
          <Link href="/" className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-300 mb-3">
            <ArrowLeft className="size-3" /> Back to site
          </Link>
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 rounded-md text-sm transition",
                  active ? "bg-indigo-600 text-white" : "text-zinc-300 hover:bg-zinc-900"
                )}
              >
                <Icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
        </aside>
        <main>{children}</main>
      </div>
    </>
  );
}

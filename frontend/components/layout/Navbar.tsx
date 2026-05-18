"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Search, User as UserIcon, LogOut, Coins, Shield } from "lucide-react";

import { useAuthStore } from "@/store/auth.store";
import { Button } from "@/components/ui/Button";
import { NotificationBell } from "./NotificationBell";

export function Navbar() {
  const router = useRouter();
  const { user, logout, isHydrated } = useAuthStore();

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 h-16 flex items-center gap-4">
        <Link href="/" className="flex items-center gap-2 text-lg font-semibold">
          <BookOpen className="size-5 text-indigo-400" />
          <span>Tales of Mist</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 ml-2">
          <Link href="/novels" className="px-3 py-1.5 rounded-md hover:bg-zinc-900 text-sm">
            Browse
          </Link>
          <Link href="/rankings" className="px-3 py-1.5 rounded-md hover:bg-zinc-900 text-sm">
            Rankings
          </Link>
          <Link href="/pricing" className="px-3 py-1.5 rounded-md hover:bg-zinc-900 text-sm">
            Pricing
          </Link>
          {user && ["author", "translator", "admin"].includes(user.role) && (
            <Link href="/dashboard/novels" className="px-3 py-1.5 rounded-md hover:bg-zinc-900 text-sm">
              Dashboard
            </Link>
          )}
        </nav>

        <Link
          href="/search"
          className="ml-auto inline-flex items-center gap-2 h-9 px-3 rounded-md bg-zinc-900 border border-zinc-800 text-sm text-zinc-400 hover:text-zinc-200"
        >
          <Search className="size-4" />
          <span className="hidden sm:inline">Search novels…</span>
        </Link>

        {!isHydrated ? (
          <div className="size-8" />
        ) : user ? (
          <>
            {user.role === "admin" && (
              <Link href="/admin" className="hidden sm:inline-flex items-center gap-1 px-2 h-9 rounded-md text-amber-400 hover:bg-zinc-900 text-sm" aria-label="Admin">
                <Shield className="size-4" />
              </Link>
            )}
            <Link
              href="/account"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 h-9 rounded-md hover:bg-zinc-900 text-sm text-amber-300"
              title="My coins"
            >
              <Coins className="size-3.5" />
              {user.coins.toLocaleString()}
            </Link>
            <NotificationBell />
            <Link
              href="/account"
              className="hidden sm:inline-flex items-center gap-2 px-3 h-9 rounded-md hover:bg-zinc-900 text-sm"
            >
              <UserIcon className="size-4" />
              {user.username}
            </Link>
            <Button variant="ghost" size="sm" onClick={handleLogout} aria-label="Log out">
              <LogOut className="size-4" />
            </Button>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <Link href="/login">
              <Button variant="ghost" size="sm">Log in</Button>
            </Link>
            <Link href="/register">
              <Button variant="primary" size="sm">Sign up</Button>
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}

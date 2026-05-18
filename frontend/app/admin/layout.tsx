"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { Navbar } from "@/components/layout/Navbar";
import { useAuthStore } from "@/store/auth.store";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, isHydrated } = useAuthStore();

  useEffect(() => {
    if (isHydrated && (!user || user.role !== "admin")) {
      router.replace("/");
    }
  }, [isHydrated, user, router]);

  if (!isHydrated || !user || user.role !== "admin") return null;

  return (
    <>
      <Navbar />
      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-8">{children}</main>
    </>
  );
}

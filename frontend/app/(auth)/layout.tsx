import Link from "next/link";
import { BookOpen } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-12">
      <Link href="/" className="flex items-center gap-2 text-lg font-semibold mb-8">
        <BookOpen className="size-5 text-indigo-400" />
        <span>Tales of Mist</span>
      </Link>
      <div className="w-full max-w-sm">{children}</div>
    </div>
  );
}

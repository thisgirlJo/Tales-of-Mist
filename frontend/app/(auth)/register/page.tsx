"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { authService } from "@/services/auth.service";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    email: "",
    username: "",
    password: "",
    password_confirm: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const update = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: e.target.value });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    setIsLoading(true);
    try {
      await authService.register(form);
      toast.success("Account created. Please check your email to verify.");
      router.push("/login");
    } catch (err: unknown) {
      const data = (err as { response?: { data?: Record<string, unknown> } })?.response?.data ?? {};
      const flat: Record<string, string> = {};
      for (const [k, v] of Object.entries(data)) {
        flat[k] = Array.isArray(v) ? String(v[0]) : String(v);
      }
      setErrors(flat);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-semibold">Create your account</h1>
        <p className="text-sm text-zinc-400 mt-1">Start reading and bookmarking in seconds.</p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <Input
          label="Email"
          type="email"
          name="email"
          required
          value={form.email}
          onChange={update("email")}
          error={errors.email}
        />
        <Input
          label="Username"
          name="username"
          required
          value={form.username}
          onChange={update("username")}
          error={errors.username}
        />
        <Input
          label="Password"
          type="password"
          name="password"
          required
          value={form.password}
          onChange={update("password")}
          error={errors.password}
        />
        <Input
          label="Confirm password"
          type="password"
          name="password_confirm"
          required
          value={form.password_confirm}
          onChange={update("password_confirm")}
          error={errors.password_confirm}
        />
        <Button type="submit" isLoading={isLoading} className="w-full">
          Create account
        </Button>
      </form>

      <p className="text-center text-sm text-zinc-400">
        Already have an account?{" "}
        <Link href="/login" className="text-indigo-400 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}

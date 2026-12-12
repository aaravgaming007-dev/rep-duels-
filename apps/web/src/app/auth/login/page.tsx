"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-6rem)] max-w-md items-center px-4 py-12">
      <div className="panel-paper w-full p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[2px] bg-[#12100d] p-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/mark-light.png" alt="RepDuels" className="h-full w-full object-contain" />
          </div>
          <div>
            <h1 className="font-display text-3xl uppercase text-[#12100d]">WELCOME BACK</h1>
            <p className="text-xs text-[#5f5a52]">Sign in to enter the arena</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-[2px] border border-[#ff4d1c] bg-[#ff4d1c]/10 px-4 py-3 text-sm font-medium text-[#ff4d1c]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block font-mono-num text-xs font-semibold uppercase tracking-wider text-[#5f5a52]">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="duelist@repduels.gg"
              className="w-full rounded-[2px] border border-[#bfb5a2] bg-[#f5f0e8] px-4 py-3 text-sm text-[#12100d] outline-none transition focus:border-[#ff4d1c]"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-mono-num text-xs font-semibold uppercase tracking-wider text-[#5f5a52]">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-[2px] border border-[#bfb5a2] bg-[#f5f0e8] px-4 py-3 text-sm text-[#12100d] outline-none transition focus:border-[#ff4d1c]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-repduel flex w-full items-center justify-center gap-2 px-5 py-3.5 text-sm uppercase tracking-wider disabled:opacity-50"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Enter Arena"}
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#5f5a52]">
          New to RepDuels?{" "}
          <Link href="/auth/register" className="font-bold text-[#ff4d1c] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

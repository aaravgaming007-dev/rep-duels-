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
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md items-center px-5 py-8">
      <div className="card-espresso w-full p-7">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#3A342F] bg-[#F2EDE4] p-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/mark-light.png" alt="RepDuels" className="h-full w-full object-contain invert" />
          </div>
          <div>
            <h1 className="font-display text-3xl font-bold text-[#F2EDE4]">
              Welcome <span className="italic text-[#D9350B]">Back</span>
            </h1>
            <p className="font-mono-num text-[11px] uppercase text-[#D5CEC2]">
              Sign in to enter the arena
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-2xl border border-[#D9350B] bg-[#D9350B]/15 px-4 py-3 text-sm text-[#F2EDE4]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block font-mono-num text-[11px] uppercase tracking-wider text-[#D5CEC2]">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="duelist@repduels.gg"
              className="w-full rounded-2xl border border-[#3A342F] bg-[#171412] px-4 py-3 text-sm text-[#F2EDE4] outline-none focus:border-[#D9350B]"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-mono-num text-[11px] uppercase tracking-wider text-[#D5CEC2]">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-2xl border border-[#3A342F] bg-[#171412] px-4 py-3 text-sm text-[#F2EDE4] outline-none focus:border-[#D9350B]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-vermilion flex w-full items-center justify-center gap-2 px-5 py-3.5 text-sm uppercase tracking-wider disabled:opacity-50"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Enter Arena"}
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#D5CEC2]">
          New to RepDuels?{" "}
          <Link href="/auth/register" className="font-bold text-[#D9350B] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { COUNTRIES } from "@/components/CountryFlag";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [country, setCountry] = useState("US");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await register({ email, password, username, country });
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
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
              Create <span className="italic text-[#D9350B]">Duelist</span>
            </h1>
            <p className="font-mono-num text-[11px] uppercase text-[#D5CEC2]">
              Claim your handle and compete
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
              Username
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={24}
              pattern="[a-zA-Z0-9_]+"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="IRON_STRIKER"
              className="w-full rounded-2xl border border-[#3A342F] bg-[#171412] px-4 py-3 text-sm text-[#F2EDE4] outline-none focus:border-[#D9350B]"
            />
          </div>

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
              Country
            </label>
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full rounded-2xl border border-[#3A342F] bg-[#171412] px-4 py-3 text-sm text-[#F2EDE4] outline-none focus:border-[#D9350B]"
            >
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block font-mono-num text-[11px] uppercase tracking-wider text-[#D5CEC2]">
              Password (min 8 chars)
            </label>
            <input
              type="password"
              required
              minLength={8}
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
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create Account"}
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#D5CEC2]">
          Already registered?{" "}
          <Link href="/auth/login" className="font-bold text-[#D9350B] hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

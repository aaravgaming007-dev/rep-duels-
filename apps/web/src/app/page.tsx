"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Dumbbell, ShieldCheck, Swords, Trophy } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getFlagEmoji } from "@/components/CountryFlag";

interface LeaderboardPreviewRow {
  rank: number;
  userId: string;
  username: string;
  country: string;
  elo: number;
  wins: number;
  winRate: number;
  verifiedReps: number;
}

export default function LandingPage() {
  const { user } = useAuth();
  const [leaders, setLeaders] = useState<LeaderboardPreviewRow[]>([]);

  useEffect(() => {
    apiFetch<{ entries: LeaderboardPreviewRow[] }>("/api/leaderboard?period=GLOBAL&limit=5")
      .then((res) => setLeaders(res.entries))
      .catch(() => setLeaders([]));
  }, []);

  return (
    <div className="px-5 py-8 space-y-8">
      {/* Hero Section */}
      <section className="space-y-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#3A342F] bg-[#231F1C] px-3.5 py-1.5 font-mono-num text-[11px] uppercase tracking-widest text-[#D5CEC2]">
          <span className="h-2 w-2 rounded-full bg-[#D9350B] animate-live" />
          PUSHUPS WITH A WITNESS · SEASON 01
        </div>

        <h1 className="font-display text-5xl font-bold leading-[0.95] tracking-tight text-[#F2EDE4] sm:text-6xl">
          Counting alone is how{" "}
          <span className="italic text-[#D9350B]">you quit.</span>
        </h1>

        <p className="max-w-xl text-base leading-relaxed text-[#D5CEC2]">
          Compete in live 1v1 Online Duels with real-time AI pose verification, or train Offline
          with Normal and Knee Push-up tracking.
        </p>

        {/* Primary Dual Mode CTAs */}
        <div className="grid gap-3 sm:grid-cols-2">
          <Link
            href={user ? "/matchmaking" : "/auth/register"}
            className="btn-vermilion flex items-center justify-center gap-2 px-6 py-4 text-sm uppercase tracking-wider"
          >
            <Swords className="h-4 w-4" />
            {user ? "Online 1v1 Duel" : "Enter Online Duel"}
            <ArrowUpRight className="h-4 w-4" />
          </Link>
          <Link
            href="/practice"
            className="flex items-center justify-center gap-2 rounded-full border border-[#3A342F] bg-[#231F1C] px-6 py-4 text-sm font-bold uppercase tracking-wider text-[#F2EDE4] transition hover:border-[#F2EDE4]"
          >
            <Dumbbell className="h-4 w-4 text-[#D9350B]" />
            Offline Solo Practice
          </Link>
        </div>
      </section>

      {/* Live Match Preview Card */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="card-espresso p-5 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-[#3A342F] pb-3 font-mono-num text-xs text-[#D5CEC2]">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#D9350B] animate-live" />
            LIVE 1V1 ARENA PREVIEW
          </span>
          <span className="text-[#D9350B]">90S · PUSHUPS</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-[#3A342F] bg-[#171412] p-4 text-center">
            <span className="font-mono-num text-[11px] uppercase text-[#D5CEC2]">YOU</span>
            <div className="font-display my-2 text-5xl font-bold text-[#F2EDE4] tabular-nums">
              42
            </div>
            <span className="font-mono-num text-[11px] text-emerald-400">98% FORM</span>
          </div>
          <div className="rounded-2xl border border-[#D9350B]/50 bg-[#171412] p-4 text-center">
            <span className="font-mono-num text-[11px] uppercase text-[#D5CEC2]">@KAIRO</span>
            <div className="font-display my-2 text-5xl font-bold text-[#D9350B] tabular-nums">
              38
            </div>
            <span className="font-mono-num text-[11px] text-[#D5CEC2]">96% FORM</span>
          </div>
        </div>

        <div className="flex items-center justify-between font-mono-num text-[11px] text-[#D5CEC2]">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#1F6B45]" />
            On-device MediaPipe CV · Zero video stored
          </span>
          <span>1M / 2M / 5M / 10M+</span>
        </div>
      </motion.section>

      {/* Two Modes Overview */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="card-espresso p-5 space-y-2">
          <div className="flex items-center gap-2 font-mono-num text-xs uppercase text-[#D9350B]">
            <Swords className="h-4 w-4" /> Mode 01 · Online Duels
          </div>
          <h2 className="font-display text-2xl font-bold text-[#F2EDE4]">
            Live 1v1 <span className="italic text-[#D9350B]">PvP</span>
          </h2>
          <p className="text-sm text-[#D5CEC2]">
            Connect with real opponents, turn on your camera, pick 1, 2, 5, or 10+ minute limits,
            and out-rep your rival.
          </p>
        </div>

        <div className="card-espresso p-5 space-y-2">
          <div className="flex items-center gap-2 font-mono-num text-xs uppercase text-[#9A6F28]">
            <Dumbbell className="h-4 w-4" /> Mode 02 · Offline Duels
          </div>
          <h2 className="font-display text-2xl font-bold text-[#F2EDE4]">
            Normal & <span className="italic text-[#D9350B]">Knee</span> Practice
          </h2>
          <p className="text-sm text-[#D5CEC2]">
            Practice offline anytime. Switch between Normal Push-ups and Knee Push-ups with real-time
            AI rep counting.
          </p>
        </div>
      </section>

      {/* Global Top Duelists */}
      <section className="card-espresso p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-[#D9350B]" />
            <h2 className="font-display text-2xl font-bold text-[#F2EDE4]">Top Duelists</h2>
          </div>
          <Link href="/leaderboard" className="font-mono-num text-xs uppercase text-[#D9350B]">
            View All ↗
          </Link>
        </div>

        {leaders.length === 0 ? (
          <p className="text-sm text-[#D5CEC2]">
            Complete an online duel to claim the #1 spot on the global board.
          </p>
        ) : (
          <div className="space-y-2">
            {leaders.map((row) => (
              <div
                key={row.userId}
                className="flex items-center justify-between rounded-2xl border border-[#3A342F] bg-[#171412] px-4 py-3 text-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono-num font-bold text-[#D9350B]">#{row.rank}</span>
                  <span className="font-bold text-[#F2EDE4]">
                    {getFlagEmoji(row.country)} {row.username}
                  </span>
                </div>
                <span className="font-mono-num text-xs text-[#D5CEC2]">{row.elo} ELO</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CloudOff, Dumbbell, Swords, Trophy, Zap } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { getOfflineSessions, OfflinePracticeRecord } from "@/lib/practice-storage";
import { PushUpType } from "@/lib/cv/pushup-detector";

interface MatchHistoryItem {
  id: string;
  durationSeconds: number;
  result: { winnerId: string | null; isDraw: boolean } | null;
  participants: Array<{
    userId: string;
    verifiedReps: number;
    user: { profile: { username: string } | null };
  }>;
}

const TIME_OPTIONS = [
  { label: "1m", seconds: 60 },
  { label: "2m", seconds: 120 },
  { label: "5m", seconds: 300 },
  { label: "10m", seconds: 600 },
  { label: "15m", seconds: 900 },
];

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [mode, setMode] = useState<"online" | "offline">("online");
  const [durationSeconds, setDurationSeconds] = useState<number>(60);
  const [pushupType, setPushupType] = useState<PushUpType>("NORMAL");
  const [recentMatches, setRecentMatches] = useState<MatchHistoryItem[]>([]);
  const [offlineSessions, setOfflineSessions] = useState<OfflinePracticeRecord[]>([]);

  useEffect(() => {
    setOfflineSessions(getOfflineSessions());
  }, []);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ matches: MatchHistoryItem[] }>("/api/matches/recent")
      .then((res) => setRecentMatches(res.matches))
      .catch(() => setRecentMatches([]));
  }, [user]);

  if (loading) {
    return <div className="p-8 text-center text-sm text-[#D5CEC2]">Loading Arena...</div>;
  }

  const p = user?.profile;
  const winRate = p && p.totalMatches > 0 ? Math.round((p.wins / p.totalMatches) * 100) : 0;

  const handlePrimaryCta = () => {
    if (mode === "online") {
      if (!user) {
        router.push("/auth/login");
        return;
      }
      router.push(`/matchmaking?duration=${durationSeconds}`);
    } else {
      router.push(`/practice?type=${pushupType}&duration=${durationSeconds}`);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-5 px-5 py-6">
      {/* Online / Offline Mode Switcher */}
      <div className="flex items-center justify-between gap-2 rounded-full border border-[#3A342F] bg-[#231F1C] p-1">
        <button
          type="button"
          onClick={() => setMode("online")}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 font-mono-num text-xs uppercase transition-colors ${
            mode === "online"
              ? "bg-[#F2EDE4] text-[#171412]"
              : "text-[#D5CEC2] hover:text-[#F2EDE4]"
          }`}
        >
          <span className="inline-block h-2 w-2 rounded-full bg-[#D9350B] animate-live" />
          ONLINE · 1V1
        </button>
        <button
          type="button"
          onClick={() => setMode("offline")}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 font-mono-num text-xs uppercase transition-colors ${
            mode === "offline"
              ? "bg-[#F2EDE4] text-[#171412]"
              : "text-[#D5CEC2] hover:text-[#F2EDE4]"
          }`}
        >
          <CloudOff className="h-3.5 w-3.5" />
          OFFLINE · SOLO
        </button>
      </div>

      {/* High-Contrast Streak Card with Tally Marks */}
      <article className="card-espresso flex flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            <span className="font-mono-num text-[11px] uppercase text-[#D5CEC2]">
              {mode === "online" ? "ACTIVE WIN STREAK" : "OFFLINE PRACTICE"}
            </span>
            <h2 className="font-display text-3xl font-bold text-[#F2EDE4] tabular-nums">
              {mode === "online"
                ? `${p?.winStreak ?? 0} Wins `
                : `${offlineSessions.length} Sets `}
              <span className="italic text-[#D5CEC2]">
                {mode === "online" ? "unbroken" : "logged"}
              </span>
            </h2>
          </div>
          <span className="font-mono-num rounded-full border border-[#3A342F] bg-[#171412] px-2.5 py-1 text-[11px] uppercase text-[#F2EDE4]">
            {mode === "online" ? "LIVE SYNC" : "LOCAL AI"}
          </span>
        </div>

        {/* Sculptural Tally Marks */}
        <div className="flex items-center justify-between border-t border-[#3A342F] pt-3">
          <svg width="136" height="24" viewBox="0 0 136 24" fill="none" aria-hidden="true">
            <path d="M6 3L5 21" stroke="#F2EDE4" strokeWidth="2" strokeLinecap="round" />
            <path d="M14 3L13 21" stroke="#F2EDE4" strokeWidth="2" strokeLinecap="round" />
            <path d="M22 3L21 21" stroke="#F2EDE4" strokeWidth="2" strokeLinecap="round" />
            <path d="M30 3L29 21" stroke="#F2EDE4" strokeWidth="2" strokeLinecap="round" />
            <path d="M2 17L34 6" stroke="#D9350B" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M48 3L47 21" stroke="#F2EDE4" strokeWidth="2" strokeLinecap="round" />
            <path d="M56 3L55 21" stroke="#F2EDE4" strokeWidth="2" strokeLinecap="round" />
            <path d="M64 3L63 21" stroke="#F2EDE4" strokeWidth="2" strokeLinecap="round" />
            <path d="M72 3L71 21" stroke="#F2EDE4" strokeWidth="2" strokeLinecap="round" />
            <path d="M44 17L76 6" stroke="#D9350B" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M90 3L89 21" stroke="#9A6F28" strokeWidth="2" strokeLinecap="round" />
            <path d="M98 3L97 21" stroke="#9A6F28" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span className="font-mono-num text-[11px] uppercase text-[#D5CEC2]">
            {p ? `${p.totalReps} TOTAL REPS` : "90° CV READY"}
          </span>
        </div>
      </article>

      {/* Time Limit & Push-Up Type Controls */}
      <div className="card-espresso space-y-3 p-4">
        <div className="flex items-center justify-between">
          <span className="font-mono-num text-[11px] uppercase text-[#D5CEC2]">TIME LIMIT</span>
          <span className="font-mono-num text-[11px] text-[#D9350B]">
            {durationSeconds / 60} MIN
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {TIME_OPTIONS.map((t) => (
            <button
              key={t.seconds}
              type="button"
              onClick={() => setDurationSeconds(t.seconds)}
              className={`rounded-full py-1.5 font-mono-num text-xs font-medium uppercase transition ${
                durationSeconds === t.seconds
                  ? "bg-[#D9350B] text-white"
                  : "border border-[#3A342F] bg-[#171412] text-[#D5CEC2]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {mode === "offline" && (
          <div className="pt-2 border-t border-[#3A342F]">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono-num text-[11px] uppercase text-[#D5CEC2]">
                PUSH-UP VARIANT
              </span>
              <span className="font-mono-num text-[11px] text-[#9A6F28]">{pushupType}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPushupType("NORMAL")}
                className={`rounded-full py-2 font-mono-num text-xs uppercase transition ${
                  pushupType === "NORMAL"
                    ? "bg-[#F2EDE4] text-[#171412] font-semibold"
                    : "border border-[#3A342F] bg-[#171412] text-[#D5CEC2]"
                }`}
              >
                Normal Pushups
              </button>
              <button
                type="button"
                onClick={() => setPushupType("KNEE")}
                className={`rounded-full py-2 font-mono-num text-xs uppercase transition ${
                  pushupType === "KNEE"
                    ? "bg-[#F2EDE4] text-[#171412] font-semibold"
                    : "border border-[#3A342F] bg-[#171412] text-[#D5CEC2]"
                }`}
              >
                Knee Pushups
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Primary Pill CTA */}
      <button
        type="button"
        onClick={handlePrimaryCta}
        className="btn-vermilion flex w-full items-center justify-center gap-2 px-6 py-4 text-sm uppercase tracking-wider"
      >
        <Zap className="h-4 w-4" />
        {mode === "online"
          ? `FIND 1V1 OPPONENT · ${durationSeconds / 60}M ↗`
          : `START ${pushupType} PRACTICE · ${durationSeconds / 60}M ↗`}
      </button>

      {/* Quick Actions Strip */}
      <div className="grid grid-cols-3 gap-2">
        <Link
          href="/matchmaking"
          className="flex flex-col items-center gap-1 rounded-2xl border border-[#3A342F] bg-[#231F1C] px-2 py-3 hover:border-[#F2EDE4]"
        >
          <Swords className="h-4 w-4 text-[#F2EDE4]" />
          <span className="font-mono-num text-[11px] uppercase text-[#F2EDE4]">ONLINE 1V1</span>
        </Link>
        <Link
          href="/practice"
          className="flex flex-col items-center gap-1 rounded-2xl border border-[#3A342F] bg-[#231F1C] px-2 py-3 hover:border-[#F2EDE4]"
        >
          <Dumbbell className="h-4 w-4 text-[#D9350B]" />
          <span className="font-mono-num text-[11px] uppercase text-[#F2EDE4]">PRACTICE</span>
        </Link>
        <Link
          href="/leaderboard"
          className="flex flex-col items-center gap-1 rounded-2xl border border-[#3A342F] bg-[#231F1C] px-2 py-3 hover:border-[#F2EDE4]"
        >
          <Trophy className="h-4 w-4 text-[#9A6F28]" />
          <span className="font-mono-num text-[11px] uppercase text-[#F2EDE4]">RANKS</span>
        </Link>
      </div>

      {/* 2-Column Stat Cards */}
      <div className="grid grid-cols-2 gap-3">
        <article className="card-espresso flex flex-col justify-between gap-2 p-4">
          <span className="font-mono-num text-[11px] uppercase text-[#D5CEC2]">TOTAL REPS</span>
          <h3 className="font-display text-3xl font-bold text-[#F2EDE4] tabular-nums">
            {p?.totalReps ?? 0} Reps
          </h3>
          <span className="text-xs text-[#D5CEC2]">Best: {p?.bestMatchReps ?? 0} in 1 match</span>
        </article>

        <article className="card-espresso flex flex-col justify-between gap-2 p-4">
          <span className="font-mono-num text-[11px] uppercase text-[#D5CEC2]">
            RECORD ({p?.wins ?? 0}W-{p?.losses ?? 0}L)
          </span>
          <h3 className="font-display text-3xl font-bold text-[#F2EDE4] tabular-nums">
            {winRate}% Win
          </h3>
          <span className="text-xs text-[#D5CEC2]">{p?.rankTitle ?? "Contender"}</span>
        </article>
      </div>

      {/* Recent Duels / Offline Sessions */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="font-mono-num text-xs uppercase text-[#D5CEC2]">
            {mode === "online" ? "RECENT ONLINE DUELS" : "LOCAL PRACTICE LOG"}
          </h2>
          <span className="font-mono-num text-[11px] uppercase text-[#D5CEC2]">
            {mode === "online" ? "VERIFIED" : "SAVED ON DEVICE"}
          </span>
        </div>

        {mode === "online" ? (
          recentMatches.length === 0 ? (
            <div className="card-espresso p-5 text-center text-xs text-[#D5CEC2]">
              No online duels yet. Tap <strong className="text-[#F2EDE4]">Find 1v1 Opponent</strong>{" "}
              to compete.
            </div>
          ) : (
            recentMatches.slice(0, 5).map((m) => {
              const me = m.participants.find((part) => part.userId === user?.id);
              const opp = m.participants.find((part) => part.userId !== user?.id);
              const won = m.result?.winnerId === user?.id;
              const draw = m.result?.isDraw;
              return (
                <Link
                  key={m.id}
                  href={`/results?id=${encodeURIComponent(m.id)}`}
                  className="flex items-center justify-between rounded-2xl border border-[#3A342F] bg-[#231F1C] p-3.5 hover:border-[#F2EDE4]"
                >
                  <div>
                    <div className="text-sm font-bold text-[#F2EDE4]">
                      VS @{opp?.user.profile?.username ?? "OPPONENT"}
                    </div>
                    <div className="font-mono-num text-[11px] text-[#D5CEC2]">
                      {me?.verifiedReps ?? 0}–{opp?.verifiedReps ?? 0} · {m.durationSeconds}S
                    </div>
                  </div>
                  <span
                    className={`font-mono-num rounded-full px-3 py-1 text-[11px] uppercase ${
                      draw
                        ? "bg-[#3A342F] text-[#F2EDE4]"
                        : won
                        ? "bg-[#D9350B] text-white"
                        : "bg-[#F2EDE4] text-[#171412]"
                    }`}
                  >
                    {draw ? "DRAW" : won ? "WIN" : "LOSS"}
                  </span>
                </Link>
              );
            })
          )
        ) : offlineSessions.length === 0 ? (
          <div className="card-espresso p-5 text-center text-xs text-[#D5CEC2]">
            No offline sets logged yet. Try Normal or Knee push-up practice!
          </div>
        ) : (
          offlineSessions.slice(0, 5).map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between rounded-2xl border border-[#3A342F] bg-[#231F1C] p-3.5"
            >
              <div>
                <div className="text-sm font-bold text-[#F2EDE4]">
                  {s.pushupType === "KNEE" ? "Knee Push-ups" : "Normal Push-ups"}
                </div>
                <div className="font-mono-num text-[11px] text-[#D5CEC2]">
                  {s.reps} REPS · {s.durationSeconds}S · {Math.round(s.avgConfidence * 100)}% AI
                </div>
              </div>
              <span className="font-mono-num rounded-full bg-[#F2EDE4] px-3 py-1 text-[11px] font-semibold uppercase text-[#171412]">
                SOLO
              </span>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

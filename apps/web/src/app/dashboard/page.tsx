"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Flame, Shield, Swords, Trophy, Zap } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { getFlagEmoji } from "@/components/CountryFlag";

interface MatchHistoryItem {
  id: string;
  mode: string;
  status: string;
  durationSeconds: number;
  createdAt: string;
  result: {
    winnerId: string | null;
    isDraw: boolean;
    repDifference: number;
  } | null;
  participants: Array<{
    userId: string;
    verifiedReps: number;
    user: {
      id: string;
      profile: {
        username: string;
        country: string;
      } | null;
    };
  }>;
}

interface LeaderRow {
  rank: number;
  userId: string;
  username: string;
  country: string;
  elo: number;
  wins: number;
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [recentMatches, setRecentMatches] = useState<MatchHistoryItem[]>([]);
  const [leaders, setLeaders] = useState<LeaderRow[]>([]);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/auth/login");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ matches: MatchHistoryItem[] }>("/api/matches/recent")
      .then((res) => setRecentMatches(res.matches))
      .catch(() => setRecentMatches([]));

    apiFetch<{ entries: LeaderRow[] }>("/api/leaderboard?period=GLOBAL&limit=5")
      .then((res) => setLeaders(res.entries))
      .catch(() => setLeaders([]));
  }, [user]);

  if (loading || !user) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-[#5f5a52]">
        Loading command center...
      </div>
    );
  }

  const p = user.profile;
  const winRate = p.totalMatches > 0 ? Math.round((p.wins / p.totalMatches) * 100) : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      {/* Top Banner */}
      <div className="panel-ink mb-8 flex flex-col justify-between gap-6 p-6 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-[2px] border border-[#ff4d1c] bg-[#12100d] text-2xl font-bold text-[#f5f0e8]">
            {p.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.avatarUrl} alt={p.username} className="h-full w-full object-cover" />
            ) : (
              p.username.slice(0, 2).toUpperCase()
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl">{getFlagEmoji(p.country)}</span>
              <h1 className="font-display text-3xl uppercase text-[#f5f0e8]">{p.username}</h1>
              <span className="rounded-[2px] bg-[#ff4d1c] px-2.5 py-0.5 font-mono-num text-[11px] font-bold uppercase tracking-wider text-white">
                {p.rankTitle}
              </span>
            </div>
            <p className="mt-1 font-mono-num text-xs text-[#8a847a]">
              ELO: <span className="font-bold text-[#f5f0e8]">{p.elo}</span> • WIN STREAK:{" "}
              <span className="font-bold text-[#f5f0e8]">{p.winStreak}</span>
            </p>
          </div>
        </div>

        <Link
          href="/matchmaking"
          className="btn-repduel inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-sm uppercase tracking-wider"
        >
          <Swords className="h-4 w-4" />
          Quick Match
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="panel-paper p-5">
          <div className="flex items-center justify-between font-mono-num text-xs uppercase tracking-wider text-[#5f5a52]">
            <span>Total Matches</span>
            <Shield className="h-4 w-4 text-[#12100d]" />
          </div>
          <div className="font-mono-num mt-2 text-3xl font-bold text-[#12100d]">
            {p.totalMatches}
          </div>
          <div className="mt-1 font-mono-num text-xs text-[#5f5a52]">
            {p.wins}W / {p.losses}L / {p.draws}D
          </div>
        </div>

        <div className="panel-paper p-5">
          <div className="flex items-center justify-between font-mono-num text-xs uppercase tracking-wider text-[#5f5a52]">
            <span>Win Rate</span>
            <Trophy className="h-4 w-4 text-[#ff4d1c]" />
          </div>
          <div className="font-mono-num mt-2 text-3xl font-bold text-[#12100d]">{winRate}%</div>
          <div className="mt-1 font-mono-num text-xs text-[#5f5a52]">
            Best Streak: {p.bestStreak}
          </div>
        </div>

        <div className="panel-paper p-5">
          <div className="flex items-center justify-between font-mono-num text-xs uppercase tracking-wider text-[#5f5a52]">
            <span>Verified Reps</span>
            <Flame className="h-4 w-4 text-[#ff4d1c]" />
          </div>
          <div className="font-mono-num mt-2 text-3xl font-bold text-[#12100d]">
            {p.totalReps}
          </div>
          <div className="mt-1 font-mono-num text-xs text-[#5f5a52]">
            Best Match: {p.bestMatchReps} reps
          </div>
        </div>

        <div className="panel-paper p-5">
          <div className="flex items-center justify-between font-mono-num text-xs uppercase tracking-wider text-[#5f5a52]">
            <span>Current Rank</span>
            <Zap className="h-4 w-4 text-[#ff4d1c]" />
          </div>
          <div className="font-mono-num mt-2 text-3xl font-bold text-[#ff4d1c]">{p.elo}</div>
          <div className="mt-1 font-mono-num text-xs text-[#5f5a52]">{p.rankTitle}</div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="panel-paper p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl uppercase text-[#12100d]">RECENT DUELS</h2>
            <Link href="/profile" className="text-xs font-bold text-[#ff4d1c] hover:underline">
              Full History
            </Link>
          </div>

          {recentMatches.length === 0 ? (
            <div className="rounded-[2px] border border-dashed border-[#bfb5a2] p-8 text-center text-sm text-[#5f5a52]">
              No completed duels yet. Hit <span className="font-bold text-[#12100d]">Quick Match</span> to enter your first Push-Up Duel.
            </div>
          ) : (
            <div className="space-y-3">
              {recentMatches.slice(0, 6).map((m) => {
                const me = m.participants.find((part) => part.userId === user.id);
                const opp = m.participants.find((part) => part.userId !== user.id);
                const won = m.result?.winnerId === user.id;
                const draw = m.result?.isDraw;
                return (
                  <Link
                    key={m.id}
                    href={`/results?id=${encodeURIComponent(m.id)}`}
                    className="flex items-center justify-between rounded-[2px] border border-[#d9d1c3] bg-[#f5f0e8] px-4 py-3 transition hover:border-[#12100d]"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`rounded-[2px] px-2 py-1 font-mono-num text-xs font-bold uppercase ${
                          draw
                            ? "bg-[#d9d1c3] text-[#12100d]"
                            : won
                            ? "bg-emerald-600 text-white"
                            : "bg-[#ff4d1c] text-white"
                        }`}
                      >
                        {draw ? "DRAW" : won ? "WIN" : "LOSS"}
                      </span>
                      <div>
                        <div className="text-sm font-bold text-[#12100d]">
                          vs {opp?.user.profile?.username ?? "Opponent"}
                        </div>
                        <div className="font-mono-num text-xs text-[#5f5a52]">
                          {m.durationSeconds}s Push-Up Duel
                        </div>
                      </div>
                    </div>
                    <div className="font-mono-num text-sm font-bold text-[#12100d]">
                      {me?.verifiedReps ?? 0} - {opp?.verifiedReps ?? 0}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="panel-paper p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl uppercase text-[#12100d]">LEADERBOARD PREVIEW</h2>
            <Link
              href="/leaderboard"
              className="text-xs font-bold text-[#ff4d1c] hover:underline"
            >
              View All
            </Link>
          </div>
          {leaders.length === 0 ? (
            <div className="rounded-[2px] border border-dashed border-[#bfb5a2] p-8 text-center text-sm text-[#5f5a52]">
              Rankings will appear once matches are completed.
            </div>
          ) : (
            <div className="space-y-2.5">
              {leaders.map((row) => (
                <Link
                  key={row.userId}
                  href={`/profile/view?u=${encodeURIComponent(row.username)}`}
                  className="flex items-center justify-between rounded-[2px] border border-[#d9d1c3] bg-[#f5f0e8] px-4 py-2.5 text-sm hover:border-[#12100d]"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num w-6 font-bold text-[#ff4d1c]">#{row.rank}</span>
                    <span className="font-bold text-[#12100d]">
                      {getFlagEmoji(row.country)} {row.username}
                    </span>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-[#5f5a52]">
                    {row.elo} ELO
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

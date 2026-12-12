"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Award, Flame, Trophy } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { getFlagEmoji } from "@/components/CountryFlag";

interface PublicProfileResponse {
  profile: {
    username: string;
    country: string;
    avatarUrl: string | null;
    bio: string | null;
    elo: number;
    rankTitle: string;
    totalMatches: number;
    wins: number;
    losses: number;
    draws: number;
    totalReps: number;
    bestMatchReps: number;
    bestStreak: number;
    user: {
      achievements: Array<{
        unlockedAt: string;
        achievement: {
          code: string;
          name: string;
          description: string;
        };
      }>;
      matchParticipations: Array<{
        matchId: string;
        verifiedReps: number;
        match: {
          id: string;
          durationSeconds: number;
          createdAt: string;
          result: { winnerId: string | null; isDraw: boolean } | null;
        };
      }>;
    };
  };
}

export default function MyProfilePage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [data, setData] = useState<PublicProfileResponse["profile"] | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/auth/login");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    apiFetch<PublicProfileResponse>(`/api/users/${user.profile.username}`)
      .then((res) => setData(res.profile))
      .catch(() => {});
  }, [user]);

  if (loading || !user) {
    return <div className="p-12 text-center text-sm text-[#5f5a52]">Loading profile...</div>;
  }

  const p = data ?? {
    ...user.profile,
    user: { achievements: [], matchParticipations: [] },
  };
  const winRate = p.totalMatches > 0 ? Math.round((p.wins / p.totalMatches) * 100) : 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="panel-ink mb-8 p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-5">
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-[2px] border border-[#ff4d1c] bg-[#12100d] text-2xl font-bold text-[#f5f0e8]">
              {p.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.avatarUrl} alt={p.username} className="h-full w-full object-cover" />
              ) : (
                p.username.slice(0, 2).toUpperCase()
              )}
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">{getFlagEmoji(p.country)}</span>
                <h1 className="font-display text-4xl uppercase text-[#f5f0e8]">{p.username}</h1>
              </div>
              <div className="mt-1 flex items-center gap-3 font-mono-num text-sm">
                <span className="font-bold text-[#ff4d1c]">{p.rankTitle}</span>
                <span className="text-[#8a847a]">{p.elo} ELO</span>
              </div>
              {p.bio && <p className="mt-2 text-sm text-[#bfb5a2]">{p.bio}</p>}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-[2px] border border-white/15 bg-[#12100d] px-4 py-3">
              <div className="font-mono-num text-xl font-bold text-[#f5f0e8]">{p.wins}</div>
              <div className="font-mono-num text-[11px] uppercase text-[#8a847a]">Wins</div>
            </div>
            <div className="rounded-[2px] border border-white/15 bg-[#12100d] px-4 py-3">
              <div className="font-mono-num text-xl font-bold text-[#f5f0e8]">{winRate}%</div>
              <div className="font-mono-num text-[11px] uppercase text-[#8a847a]">Win Rate</div>
            </div>
            <div className="rounded-[2px] border border-white/15 bg-[#12100d] px-4 py-3">
              <div className="font-mono-num text-xl font-bold text-[#ff4d1c]">{p.totalReps}</div>
              <div className="font-mono-num text-[11px] uppercase text-[#8a847a]">Reps</div>
            </div>
          </div>
        </div>
      </div>

      {/* Achievements */}
      <div className="panel-paper mb-8 p-6">
        <div className="mb-4 flex items-center gap-2">
          <Award className="h-5 w-5 text-[#ff4d1c]" />
          <h2 className="font-display text-2xl uppercase text-[#12100d]">ACHIEVEMENT BADGES</h2>
        </div>
        {p.user.achievements.length === 0 ? (
          <p className="text-sm text-[#5f5a52]">Complete duels to unlock competitive badges.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {p.user.achievements.map((ua) => (
              <div
                key={ua.achievement.code}
                className="rounded-[2px] border border-[#ff4d1c]/40 bg-[#f5f0e8] p-4"
              >
                <div className="flex items-center gap-2 font-bold text-[#12100d]">
                  <Trophy className="h-4 w-4 text-[#ff4d1c]" />
                  {ua.achievement.name}
                </div>
                <p className="mt-1 text-xs text-[#5f5a52]">{ua.achievement.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Match History */}
      <div className="panel-paper p-6">
        <div className="mb-4 flex items-center gap-2">
          <Flame className="h-5 w-5 text-[#ff4d1c]" />
          <h2 className="font-display text-2xl uppercase text-[#12100d]">MATCH HISTORY</h2>
        </div>
        {p.user.matchParticipations.length === 0 ? (
          <p className="text-sm text-[#5f5a52]">No matches recorded yet.</p>
        ) : (
          <div className="space-y-2.5">
            {p.user.matchParticipations.map((mp) => (
              <div
                key={mp.matchId}
                className="flex items-center justify-between rounded-[2px] border border-[#d9d1c3] bg-[#f5f0e8] px-4 py-3 text-sm"
              >
                <div>
                  <span className="font-bold text-[#12100d]">Push-Up Duel</span>
                  <span className="ml-2 font-mono-num text-xs text-[#5f5a52]">
                    {mp.match.durationSeconds}s
                  </span>
                </div>
                <div className="font-mono-num font-bold text-[#12100d]">
                  {mp.verifiedReps} reps
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

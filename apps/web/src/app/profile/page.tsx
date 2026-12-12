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
    return <div className="p-12 text-center text-sm text-[#D5CEC2]">Loading profile...</div>;
  }

  const p = data ?? {
    ...user.profile,
    user: { achievements: [], matchParticipations: [] },
  };
  const winRate = p.totalMatches > 0 ? Math.round((p.wins / p.totalMatches) * 100) : 0;

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-5 py-6">
      <div className="card-espresso p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border border-[#D9350B] bg-[#171412] text-xl font-bold text-[#F2EDE4]">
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
                <h1 className="font-display text-3xl font-bold text-[#F2EDE4]">{p.username}</h1>
              </div>
              <div className="mt-1 flex items-center gap-3 font-mono-num text-xs">
                <span className="font-bold text-[#D9350B]">{p.rankTitle}</span>
                <span className="text-[#D5CEC2]">{p.elo} ELO</span>
              </div>
              {p.bio && <p className="mt-2 text-xs text-[#D5CEC2]">{p.bio}</p>}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl border border-[#3A342F] bg-[#171412] px-3 py-2.5">
              <div className="font-mono-num text-lg font-bold text-[#F2EDE4]">{p.wins}</div>
              <div className="font-mono-num text-[10px] uppercase text-[#D5CEC2]">Wins</div>
            </div>
            <div className="rounded-2xl border border-[#3A342F] bg-[#171412] px-3 py-2.5">
              <div className="font-mono-num text-lg font-bold text-[#F2EDE4]">{winRate}%</div>
              <div className="font-mono-num text-[10px] uppercase text-[#D5CEC2]">Win</div>
            </div>
            <div className="rounded-2xl border border-[#3A342F] bg-[#171412] px-3 py-2.5">
              <div className="font-mono-num text-lg font-bold text-[#D9350B]">{p.totalReps}</div>
              <div className="font-mono-num text-[10px] uppercase text-[#D5CEC2]">Reps</div>
            </div>
          </div>
        </div>
      </div>

      {/* Achievements */}
      <div className="card-espresso p-5">
        <div className="mb-3 flex items-center gap-2">
          <Award className="h-5 w-5 text-[#D9350B]" />
          <h2 className="font-display text-2xl font-bold text-[#F2EDE4]">Achievements</h2>
        </div>
        {p.user.achievements.length === 0 ? (
          <p className="text-xs text-[#D5CEC2]">Complete duels to unlock competitive badges.</p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {p.user.achievements.map((ua) => (
              <div
                key={ua.achievement.code}
                className="rounded-2xl border border-[#D9350B]/40 bg-[#171412] p-3.5"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-[#F2EDE4]">
                  <Trophy className="h-4 w-4 text-[#D9350B]" />
                  {ua.achievement.name}
                </div>
                <p className="mt-1 text-xs text-[#D5CEC2]">{ua.achievement.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Match History */}
      <div className="card-espresso p-5">
        <div className="mb-3 flex items-center gap-2">
          <Flame className="h-5 w-5 text-[#D9350B]" />
          <h2 className="font-display text-2xl font-bold text-[#F2EDE4]">Match History</h2>
        </div>
        {p.user.matchParticipations.length === 0 ? (
          <p className="text-xs text-[#D5CEC2]">No matches recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {p.user.matchParticipations.map((mp) => (
              <div
                key={mp.matchId}
                className="flex items-center justify-between rounded-2xl border border-[#3A342F] bg-[#171412] px-4 py-3 text-sm"
              >
                <div>
                  <span className="font-bold text-[#F2EDE4]">Push-Up Duel</span>
                  <span className="ml-2 font-mono-num text-xs text-[#D5CEC2]">
                    {mp.match.durationSeconds}s
                  </span>
                </div>
                <div className="font-mono-num font-bold text-[#F2EDE4]">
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

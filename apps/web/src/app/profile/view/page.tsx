"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Award, Trophy } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getFlagEmoji } from "@/components/CountryFlag";

interface PublicProfile {
  username: string;
  country: string;
  avatarUrl: string | null;
  bio: string | null;
  elo: number;
  rankTitle: string;
  totalMatches: number;
  wins: number;
  losses: number;
  totalReps: number;
  user: {
    achievements: Array<{
      achievement: { code: string; name: string; description: string };
    }>;
  };
}

function PublicProfileInner() {
  const searchParams = useSearchParams();
  const username = searchParams.get("u") ?? "";
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!username) {
      setError("Player not specified");
      return;
    }
    apiFetch<{ profile: PublicProfile }>(`/api/users/${encodeURIComponent(username)}`)
      .then((res) => setProfile(res.profile))
      .catch((err) => setError(err instanceof Error ? err.message : "Player not found"));
  }, [username]);

  if (error) {
    return <div className="p-12 text-center text-sm text-[#D9350B]">{error}</div>;
  }
  if (!profile) {
    return <div className="p-12 text-center text-sm text-[#D5CEC2]">Loading player...</div>;
  }

  const winRate =
    profile.totalMatches > 0 ? Math.round((profile.wins / profile.totalMatches) * 100) : 0;

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-5 py-6">
      <div className="card-espresso p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl">{getFlagEmoji(profile.country)}</span>
              <h1 className="font-display text-3xl font-bold text-[#F2EDE4]">{profile.username}</h1>
            </div>
            <p className="mt-1 font-mono-num text-xs text-[#D5CEC2]">
              <span className="font-bold text-[#D9350B]">{profile.rankTitle}</span> •{" "}
              <span className="text-[#F2EDE4]">{profile.elo} ELO</span>
            </p>
            {profile.bio && <p className="mt-2 text-xs text-[#D5CEC2]">{profile.bio}</p>}
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl border border-[#3A342F] bg-[#171412] px-3 py-2.5">
              <div className="font-mono-num text-lg font-bold text-[#F2EDE4]">{profile.wins}</div>
              <div className="font-mono-num text-[10px] uppercase text-[#D5CEC2]">Wins</div>
            </div>
            <div className="rounded-2xl border border-[#3A342F] bg-[#171412] px-3 py-2.5">
              <div className="font-mono-num text-lg font-bold text-[#F2EDE4]">{winRate}%</div>
              <div className="font-mono-num text-[10px] uppercase text-[#D5CEC2]">Win</div>
            </div>
            <div className="rounded-2xl border border-[#3A342F] bg-[#171412] px-3 py-2.5">
              <div className="font-mono-num text-lg font-bold text-[#D9350B]">
                {profile.totalReps}
              </div>
              <div className="font-mono-num text-[10px] uppercase text-[#D5CEC2]">Reps</div>
            </div>
          </div>
        </div>
      </div>

      <div className="card-espresso p-5">
        <div className="mb-3 flex items-center gap-2">
          <Award className="h-5 w-5 text-[#D9350B]" />
          <h2 className="font-display text-2xl font-bold text-[#F2EDE4]">Achievements</h2>
        </div>
        {profile.user.achievements.length === 0 ? (
          <p className="text-xs text-[#D5CEC2]">No achievements unlocked yet.</p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {profile.user.achievements.map((ua) => (
              <div
                key={ua.achievement.code}
                className="rounded-2xl border border-[#3A342F] bg-[#171412] p-3.5"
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
    </div>
  );
}

export default function PublicProfilePage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-[#D5CEC2]">Loading player...</div>}>
      <PublicProfileInner />
    </Suspense>
  );
}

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
    return <div className="p-12 text-center text-sm font-medium text-[#ff4d1c]">{error}</div>;
  }
  if (!profile) {
    return <div className="p-12 text-center text-sm text-[#5f5a52]">Loading player...</div>;
  }

  const winRate =
    profile.totalMatches > 0 ? Math.round((profile.wins / profile.totalMatches) * 100) : 0;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="panel-ink mb-8 p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">{getFlagEmoji(profile.country)}</span>
              <h1 className="font-display text-4xl uppercase text-[#f5f0e8]">{profile.username}</h1>
            </div>
            <p className="mt-1 font-mono-num text-sm text-[#8a847a]">
              <span className="font-bold text-[#ff4d1c]">{profile.rankTitle}</span> •{" "}
              <span className="text-[#f5f0e8]">{profile.elo} ELO</span>
            </p>
            {profile.bio && <p className="mt-2 text-sm text-[#bfb5a2]">{profile.bio}</p>}
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-[2px] border border-white/15 bg-[#12100d] px-4 py-3">
              <div className="font-mono-num text-xl font-bold text-[#f5f0e8]">{profile.wins}</div>
              <div className="font-mono-num text-[11px] uppercase text-[#8a847a]">Wins</div>
            </div>
            <div className="rounded-[2px] border border-white/15 bg-[#12100d] px-4 py-3">
              <div className="font-mono-num text-xl font-bold text-[#f5f0e8]">{winRate}%</div>
              <div className="font-mono-num text-[11px] uppercase text-[#8a847a]">Win Rate</div>
            </div>
            <div className="rounded-[2px] border border-white/15 bg-[#12100d] px-4 py-3">
              <div className="font-mono-num text-xl font-bold text-[#ff4d1c]">
                {profile.totalReps}
              </div>
              <div className="font-mono-num text-[11px] uppercase text-[#8a847a]">Reps</div>
            </div>
          </div>
        </div>
      </div>

      <div className="panel-paper p-6">
        <div className="mb-4 flex items-center gap-2">
          <Award className="h-5 w-5 text-[#ff4d1c]" />
          <h2 className="font-display text-2xl uppercase text-[#12100d]">ACHIEVEMENTS</h2>
        </div>
        {profile.user.achievements.length === 0 ? (
          <p className="text-sm text-[#5f5a52]">No achievements unlocked yet.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {profile.user.achievements.map((ua) => (
              <div
                key={ua.achievement.code}
                className="rounded-[2px] border border-[#d9d1c3] bg-[#f5f0e8] p-4"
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
    </div>
  );
}

export default function PublicProfilePage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-[#5f5a52]">Loading player...</div>}>
      <PublicProfileInner />
    </Suspense>
  );
}

"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, RotateCcw, Trophy } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { getSocket } from "@/lib/socket/client";
import { getFlagEmoji } from "@/components/CountryFlag";

interface MatchDetail {
  id: string;
  durationSeconds: number;
  status: string;
  result: {
    winnerId: string | null;
    isDraw: boolean;
    repDifference: number;
    endReason: string;
  } | null;
  participants: Array<{
    userId: string;
    verifiedReps: number;
    rejectedReps: number;
    avgConfidence: number;
    user: {
      id: string;
      profile: {
        username: string;
        country: string;
        elo: number;
        rankTitle: string;
      } | null;
    };
  }>;
}

function ResultsInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, loading, refreshUser } = useAuth();
  const matchId = searchParams.get("id") ?? "";

  const [match, setMatch] = useState<MatchDetail | null>(null);
  const [rematchIncoming, setRematchIncoming] = useState<string | null>(null);
  const [rematchSent, setRematchSent] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/auth/login");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!user || !matchId) return;
    apiFetch<{ match: MatchDetail }>(`/api/matches/${matchId}`)
      .then((res) => {
        setMatch(res.match);
        void refreshUser();
      })
      .catch(() => {});

    const socket = getSocket();
    const onRequested = (data: { matchId: string; fromUsername: string }) => {
      if (data.matchId === matchId) {
        setRematchIncoming(data.fromUsername);
      }
    };
    const onAccepted = (data: { newMatchId: string }) => {
      router.push(`/duel?id=${encodeURIComponent(data.newMatchId)}`);
    };

    socket.on("rematch:requested", onRequested);
    socket.on("rematch:accepted", onAccepted);
    return () => {
      socket.off("rematch:requested", onRequested);
      socket.off("rematch:accepted", onAccepted);
    };
  }, [user, matchId, router, refreshUser]);

  if (loading || !user || !match) {
    return <div className="p-12 text-center text-sm text-[#5f5a52]">Loading match results...</div>;
  }

  const me = match.participants.find((p) => p.userId === user.id);
  const opp = match.participants.find((p) => p.userId !== user.id);
  const isDraw = match.result?.isDraw ?? false;
  const didWin = match.result?.winnerId === user.id;

  const requestRematch = () => {
    setRematchSent(true);
    getSocket().emit("rematch:request", { matchId });
  };

  const acceptRematch = () => {
    getSocket().emit("rematch:accept", { matchId });
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="panel-paper p-8 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-[2px] bg-[#12100d] text-[#ff4d1c]">
          <Trophy className="h-8 w-8" />
        </div>

        <h1 className="font-display text-5xl uppercase tracking-tight text-[#12100d]">
          {isDraw ? "DRAW" : didWin ? "VICTORY" : "DEFEAT"}
        </h1>
        <p className="mt-1 font-mono-num text-xs uppercase text-[#5f5a52]">
          Push-Up Duel • {match.durationSeconds}s • {match.result?.endReason ?? "COMPLETED"}
        </p>

        <div className="my-8 grid grid-cols-2 gap-4">
          <div className="panel-ink p-6">
            <div className="font-mono-num text-xs font-semibold uppercase tracking-wider text-[#8a847a]">
              {getFlagEmoji(me?.user.profile?.country ?? "US")} {me?.user.profile?.username ?? "You"}
            </div>
            <div className="font-mono-num mt-3 text-5xl font-bold text-[#ff4d1c]">
              {me?.verifiedReps ?? 0}
            </div>
            <div className="mt-1 font-mono-num text-xs text-[#8a847a]">
              Verified Reps • {Math.round((me?.avgConfidence ?? 0) * 100)}% AI Conf
            </div>
          </div>

          <div className="panel-ink p-6">
            <div className="font-mono-num text-xs font-semibold uppercase tracking-wider text-[#8a847a]">
              {getFlagEmoji(opp?.user.profile?.country ?? "US")}{" "}
              {opp?.user.profile?.username ?? "Opponent"}
            </div>
            <div className="font-mono-num mt-3 text-5xl font-bold text-[#f5f0e8]">
              {opp?.verifiedReps ?? 0}
            </div>
            <div className="mt-1 font-mono-num text-xs text-[#8a847a]">
              Verified Reps • {Math.round((opp?.avgConfidence ?? 0) * 100)}% AI Conf
            </div>
          </div>
        </div>

        <div className="mb-8 rounded-[2px] border border-[#d9d1c3] bg-[#f5f0e8] px-4 py-3 text-sm text-[#5f5a52]">
          Repetition Difference:{" "}
          <strong className="font-mono-num text-[#12100d]">
            {match.result?.repDifference ?? 0}
          </strong>{" "}
          reps
        </div>

        {rematchIncoming && (
          <div className="mb-6 rounded-[2px] border border-[#ff4d1c] bg-[#ff4d1c]/10 p-4">
            <p className="text-sm font-bold text-[#12100d]">
              {rematchIncoming} challenged you to a rematch!
            </p>
            <button
              onClick={acceptRematch}
              className="btn-repduel mt-3 px-5 py-2 text-xs uppercase"
            >
              Accept Rematch
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-4">
          <button
            onClick={requestRematch}
            disabled={rematchSent}
            className="btn-repduel inline-flex items-center gap-2 px-6 py-3 text-sm uppercase tracking-wider disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            {rematchSent ? "Rematch Requested" : "Rematch"}
          </button>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-[2px] border border-[#12100d] bg-[#f5f0e8] px-6 py-3 text-sm font-bold text-[#12100d] hover:bg-[#efe8dc]"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ResultsPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-[#5f5a52]">Loading results...</div>}>
      <ResultsInner />
    </Suspense>
  );
}

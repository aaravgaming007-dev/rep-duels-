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
    return <div className="p-12 text-center text-sm text-[#D5CEC2]">Loading match results...</div>;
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
    <div className="mx-auto max-w-md px-5 py-8">
      <div className="card-espresso p-7 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#3A342F] bg-[#171412] text-[#D9350B]">
          <Trophy className="h-7 w-7" />
        </div>

        <h1 className="font-display text-5xl font-bold text-[#F2EDE4]">
          {isDraw ? "Draw" : didWin ? "Victory" : "Defeat"}
        </h1>
        <p className="mt-1 font-mono-num text-xs uppercase text-[#D5CEC2]">
          Push-Up Duel • {match.durationSeconds}s • {match.result?.endReason ?? "COMPLETED"}
        </p>

        <div className="my-6 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-[#D9350B]/50 bg-[#171412] p-5">
            <div className="font-mono-num text-[11px] uppercase text-[#D5CEC2]">
              {getFlagEmoji(me?.user.profile?.country ?? "US")} {me?.user.profile?.username ?? "You"}
            </div>
            <div className="font-display mt-2 text-5xl font-bold text-[#D9350B] tabular-nums">
              {me?.verifiedReps ?? 0}
            </div>
            <div className="mt-1 font-mono-num text-[11px] text-[#D5CEC2]">
              {Math.round((me?.avgConfidence ?? 0) * 100)}% AI
            </div>
          </div>

          <div className="rounded-2xl border border-[#3A342F] bg-[#171412] p-5">
            <div className="font-mono-num text-[11px] uppercase text-[#D5CEC2]">
              {getFlagEmoji(opp?.user.profile?.country ?? "US")}{" "}
              {opp?.user.profile?.username ?? "Opponent"}
            </div>
            <div className="font-display mt-2 text-5xl font-bold text-[#F2EDE4] tabular-nums">
              {opp?.verifiedReps ?? 0}
            </div>
            <div className="mt-1 font-mono-num text-[11px] text-[#D5CEC2]">
              {Math.round((opp?.avgConfidence ?? 0) * 100)}% AI
            </div>
          </div>
        </div>

        <div className="mb-6 rounded-full border border-[#3A342F] bg-[#171412] px-4 py-2 font-mono-num text-xs text-[#D5CEC2]">
          MARGIN: <strong className="text-[#F2EDE4]">{match.result?.repDifference ?? 0}</strong> REPS
        </div>

        {rematchIncoming && (
          <div className="mb-5 rounded-2xl border border-[#D9350B] bg-[#D9350B]/15 p-4">
            <p className="text-sm font-bold text-[#F2EDE4]">
              {rematchIncoming} challenged you to a rematch!
            </p>
            <button
              onClick={acceptRematch}
              className="btn-vermilion mt-3 px-5 py-2 text-xs uppercase"
            >
              Accept Rematch
            </button>
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          <button
            onClick={requestRematch}
            disabled={rematchSent}
            className="btn-vermilion flex w-full items-center justify-center gap-2 px-6 py-3.5 text-xs uppercase tracking-wider disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            {rematchSent ? "Rematch Requested" : "Rematch ↗"}
          </button>
          <Link
            href="/dashboard"
            className="flex w-full items-center justify-center gap-2 rounded-full border border-[#3A342F] bg-[#171412] px-6 py-3.5 text-xs font-bold uppercase text-[#F2EDE4] hover:border-[#F2EDE4]"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to Arena
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ResultsPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-[#D5CEC2]">Loading results...</div>}>
      <ResultsInner />
    </Suspense>
  );
}

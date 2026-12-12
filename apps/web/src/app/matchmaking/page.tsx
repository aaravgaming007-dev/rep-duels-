"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, Radar, ShieldCheck, Swords, X } from "lucide-react";
import { MatchFoundPayload } from "@repduel/shared";
import { useAuth } from "@/context/AuthContext";
import { getSocket } from "@/lib/socket/client";
import { getFlagEmoji } from "@/components/CountryFlag";

const TIME_LIMITS = [
  { label: "1 Min", seconds: 60 },
  { label: "2 Min", seconds: 120 },
  { label: "5 Min", seconds: 300 },
  { label: "10 Min", seconds: 600 },
  { label: "15 Min", seconds: 900 },
];

function MatchmakingInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading } = useAuth();
  const initialDuration = Number(searchParams.get("duration") ?? 60) || 60;

  const [durationSeconds, setDurationSeconds] = useState(initialDuration);
  const [searching, setSearching] = useState(false);
  const [queuePosition, setQueuePosition] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [matched, setMatched] = useState<MatchFoundPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/auth/login");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!searching) {
      setElapsedSeconds(0);
      return;
    }
    const id = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [searching]);

  useEffect(() => {
    if (!user) return;
    const socket = getSocket();

    const onJoined = (data: { position: number }) => {
      setSearching(true);
      setQueuePosition(data.position);
      setError(null);
    };
    const onCancelled = () => {
      setSearching(false);
      setQueuePosition(null);
    };
    const onError = (data: { message: string }) => {
      setError(data.message);
      setSearching(false);
    };
    const onFound = (data: MatchFoundPayload) => {
      setSearching(false);
      setMatched(data);
      sessionStorage.setItem(`repduel_match_${data.matchId}`, JSON.stringify(data));
      setTimeout(() => {
        router.push(`/duel?id=${encodeURIComponent(data.matchId)}`);
      }, 1500);
    };

    socket.on("queue:joined", onJoined);
    socket.on("queue:cancelled", onCancelled);
    socket.on("queue:error", onError);
    socket.on("match:found", onFound);

    return () => {
      socket.off("queue:joined", onJoined);
      socket.off("queue:cancelled", onCancelled);
      socket.off("queue:error", onError);
      socket.off("match:found", onFound);
    };
  }, [user, router]);

  const startSearch = () => {
    setError(null);
    const socket = getSocket();
    socket.emit("queue:join", { mode: "PUSH_UP_DUEL", durationSeconds });
  };

  const cancelSearch = () => {
    getSocket().emit("queue:leave");
    setSearching(false);
  };

  if (loading || !user) {
    return <div className="p-12 text-center text-sm text-[#D5CEC2]">Loading matchmaking...</div>;
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md items-center px-5 py-8">
      <div className="card-espresso w-full p-6 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#3A342F] bg-[#171412] px-3 py-1 font-mono-num text-[11px] uppercase tracking-widest text-[#D5CEC2]">
          <Swords className="h-3.5 w-3.5 text-[#D9350B]" />
          ONLINE 1V1 · PUSH-UP DUEL
        </div>

        <h1 className="font-display text-4xl font-bold text-[#F2EDE4]">
          Find <span className="italic text-[#D9350B]">Rival</span>
        </h1>
        <p className="mt-2 text-sm text-[#D5CEC2]">
          Select your duel duration and enter the live global queue.
        </p>

        {error && (
          <div className="mt-5 rounded-2xl border border-[#D9350B] bg-[#D9350B]/15 px-4 py-3 text-sm text-[#F2EDE4]">
            {error}
          </div>
        )}

        {matched ? (
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="mt-6 rounded-2xl border border-[#D9350B] bg-[#171412] p-6"
          >
            <div className="font-mono-num text-xs uppercase tracking-widest text-[#D9350B]">
              Opponent Found!
            </div>
            <div className="mt-3 font-display text-3xl font-bold text-[#F2EDE4]">
              {getFlagEmoji(matched.opponent.country)} {matched.opponent.username}
            </div>
            <div className="mt-1 font-mono-num text-xs text-[#D5CEC2]">
              {matched.opponent.elo} ELO • {matched.durationSeconds / 60} Min Match
            </div>
            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-emerald-400">
              <Loader2 className="h-4 w-4 animate-spin" />
              Entering private Duel Arena...
            </div>
          </motion.div>
        ) : searching ? (
          <div className="mt-8 space-y-6">
            <div className="relative mx-auto flex h-28 w-28 items-center justify-center">
              <motion.div
                animate={{ scale: [1, 1.35, 1], opacity: [0.6, 0.15, 0.6] }}
                transition={{ duration: 1.8, repeat: Infinity }}
                className="absolute inset-0 rounded-full border-2 border-[#D9350B]"
              />
              <Radar className="h-10 w-10 text-[#D9350B] animate-spin" />
            </div>

            <div>
              <div className="font-display text-2xl font-bold text-[#F2EDE4]">
                Scanning Arena...
              </div>
              <div className="font-mono-num mt-1 text-xs text-[#D5CEC2]">
                Elapsed: {elapsedSeconds}s {queuePosition ? `• Queue #${queuePosition}` : ""}
              </div>
            </div>

            <button
              onClick={cancelSearch}
              className="inline-flex items-center gap-2 rounded-full border border-[#3A342F] bg-[#171412] px-6 py-3 text-xs font-bold uppercase text-[#F2EDE4] hover:border-[#D9350B]"
            >
              <X className="h-4 w-4" />
              Cancel Search
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            <div className="text-left">
              <label className="mb-2 block font-mono-num text-[11px] uppercase tracking-wider text-[#D5CEC2]">
                Duel Time Limit
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {TIME_LIMITS.map((t) => (
                  <button
                    key={t.seconds}
                    type="button"
                    onClick={() => setDurationSeconds(t.seconds)}
                    className={`rounded-full py-2 font-mono-num text-xs uppercase transition ${
                      durationSeconds === t.seconds
                        ? "bg-[#D9350B] text-white"
                        : "border border-[#3A342F] bg-[#171412] text-[#D5CEC2]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={startSearch}
              className="btn-vermilion flex w-full items-center justify-center gap-2 px-6 py-4 text-sm uppercase tracking-wider"
            >
              <Swords className="h-4 w-4" />
              Find Opponent ↗
            </button>

            <div className="flex items-center justify-center gap-2 text-xs text-[#D5CEC2]">
              <ShieldCheck className="h-4 w-4 text-[#1F6B45]" />
              Camera & MediaPipe AI will activate in the Duel Arena.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function MatchmakingPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-[#D5CEC2]">Loading...</div>}>
      <MatchmakingInner />
    </Suspense>
  );
}

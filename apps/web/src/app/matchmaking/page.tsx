"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, Radar, ShieldCheck, Swords, X } from "lucide-react";
import { MatchFoundPayload } from "@repduel/shared";
import { useAuth } from "@/context/AuthContext";
import { getSocket } from "@/lib/socket/client";
import { getFlagEmoji } from "@/components/CountryFlag";

export default function MatchmakingPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [durationSeconds, setDurationSeconds] = useState(60);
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
    if (user?.settings?.preferredDuration) {
      setDurationSeconds(user.settings.preferredDuration);
    }
  }, [user]);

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
    const socket = getSocket();
    socket.emit("queue:leave");
    setSearching(false);
  };

  if (loading || !user) {
    return <div className="p-12 text-center text-sm text-[#5f5a52]">Loading matchmaking...</div>;
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-6rem)] max-w-2xl items-center px-4 py-12">
      <div className="panel-paper w-full p-8 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-[2px] bg-[#12100d] px-3 py-1 font-mono-num text-xs font-semibold uppercase tracking-widest text-[#f5f0e8]">
          <Swords className="h-3.5 w-3.5 text-[#ff4d1c]" />
          Push-Up Duel • 1v1 Ranked
        </div>

        <h1 className="font-display text-4xl uppercase text-[#12100d]">MATCHMAKING</h1>
        <p className="mt-2 text-sm text-[#5f5a52]">
          Real-time global queue. You will be paired with an active opponent.
        </p>

        {error && (
          <div className="mt-5 rounded-[2px] border border-[#ff4d1c] bg-[#ff4d1c]/10 px-4 py-3 text-sm font-medium text-[#ff4d1c]">
            {error}
          </div>
        )}

        {matched ? (
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="panel-ink mt-8 p-6"
          >
            <div className="font-mono-num text-xs font-bold uppercase tracking-widest text-[#ff4d1c]">
              Opponent Found!
            </div>
            <div className="mt-3 font-display text-3xl uppercase text-[#f5f0e8]">
              {getFlagEmoji(matched.opponent.country)} {matched.opponent.username}
            </div>
            <div className="mt-1 font-mono-num text-xs text-[#8a847a]">
              {matched.opponent.elo} ELO • {matched.durationSeconds}s Match
            </div>
            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-emerald-400">
              <Loader2 className="h-4 w-4 animate-spin" />
              Entering private Duel Arena...
            </div>
          </motion.div>
        ) : searching ? (
          <div className="mt-8 space-y-6">
            <div className="relative mx-auto flex h-32 w-32 items-center justify-center">
              <motion.div
                animate={{ scale: [1, 1.35, 1], opacity: [0.6, 0.15, 0.6] }}
                transition={{ duration: 1.8, repeat: Infinity }}
                className="absolute inset-0 rounded-full border-2 border-[#ff4d1c]"
              />
              <Radar className="h-12 w-12 text-[#ff4d1c] animate-spin" />
            </div>

            <div>
              <div className="font-display text-2xl uppercase text-[#12100d]">
                SEARCHING FOR OPPONENT...
              </div>
              <div className="font-mono-num mt-1 text-sm text-[#5f5a52]">
                Elapsed: {elapsedSeconds}s {queuePosition ? `• Queue #${queuePosition}` : ""}
              </div>
            </div>

            <button
              onClick={cancelSearch}
              className="inline-flex items-center gap-2 rounded-[2px] border border-[#12100d] bg-[#f5f0e8] px-6 py-3 text-sm font-bold text-[#12100d] transition hover:border-[#ff4d1c] hover:text-[#ff4d1c]"
            >
              <X className="h-4 w-4" />
              Cancel Search
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            <div className="mx-auto max-w-xs text-left">
              <label className="mb-1.5 block font-mono-num text-xs font-semibold uppercase tracking-wider text-[#5f5a52]">
                Match Duration
              </label>
              <select
                value={durationSeconds}
                onChange={(e) => setDurationSeconds(Number(e.target.value))}
                className="w-full rounded-[2px] border border-[#bfb5a2] bg-[#f5f0e8] px-4 py-3 text-sm text-[#12100d] outline-none focus:border-[#ff4d1c]"
              >
                <option value={30}>30 Seconds (Blitz)</option>
                <option value={60}>60 Seconds (Standard)</option>
                <option value={90}>90 Seconds (Endurance)</option>
                <option value={120}>120 Seconds (Titan)</option>
              </select>
            </div>

            <button
              onClick={startSearch}
              className="btn-repduel inline-flex w-full max-w-xs items-center justify-center gap-2.5 px-8 py-4 text-sm uppercase tracking-wider"
            >
              <Swords className="h-4 w-4" />
              Find Opponent
            </button>

            <div className="flex items-center justify-center gap-2 text-xs text-[#5f5a52]">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Ensure camera access is enabled before entering the duel room.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Trophy } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { COUNTRIES, getFlagEmoji } from "@/components/CountryFlag";

interface LeaderboardEntryRow {
  rank: number;
  userId: string;
  username: string;
  country: string;
  elo: number;
  rankTitle: string;
  wins: number;
  losses: number;
  totalMatches: number;
  winRate: number;
  verifiedReps: number;
}

export default function LeaderboardPage() {
  const [period, setPeriod] = useState<"GLOBAL" | "WEEKLY" | "MONTHLY">("GLOBAL");
  const [country, setCountry] = useState<string>("");
  const [entries, setEntries] = useState<LeaderboardEntryRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ period, limit: "50" });
    if (country) params.set("country", country);

    apiFetch<{ entries: LeaderboardEntryRow[] }>(`/api/leaderboard?${params.toString()}`)
      .then((res) => setEntries(res.entries))
      .catch(() => setEntries([]))
      .finally(() => setLoading(false));
  }, [period, country]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Trophy className="h-6 w-6 text-[#ff4d1c]" />
            <h1 className="font-display text-4xl uppercase text-[#12100d]">
              GLOBAL LEADERBOARD
            </h1>
          </div>
          <p className="mt-1 text-sm text-[#5f5a52]">
            Verified ELO rankings, win rates, and total push-ups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-[2px] border border-[#bfb5a2] bg-[#fbf8f2] p-1">
            {(["GLOBAL", "WEEKLY", "MONTHLY"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`rounded-[2px] px-3.5 py-1.5 font-mono-num text-xs font-bold uppercase transition ${
                  period === p ? "bg-[#ff4d1c] text-white" : "text-[#5f5a52] hover:text-[#12100d]"
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="rounded-[2px] border border-[#bfb5a2] bg-[#fbf8f2] px-3.5 py-2 text-xs font-bold text-[#12100d] outline-none focus:border-[#ff4d1c]"
          >
            <option value="">All Countries</option>
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name} ({c.code})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="panel-paper overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#5f5a52]">Loading rankings...</div>
        ) : entries.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#5f5a52]">
            No rankings available for this filter yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#d9d1c3] bg-[#efe8dc] font-mono-num text-xs uppercase tracking-wider text-[#5f5a52]">
                <tr>
                  <th className="px-5 py-3.5">Rank</th>
                  <th className="px-5 py-3.5">Duelist</th>
                  <th className="px-5 py-3.5">Tier</th>
                  <th className="px-5 py-3.5">ELO</th>
                  <th className="px-5 py-3.5">Wins</th>
                  <th className="px-5 py-3.5">Win Rate</th>
                  <th className="px-5 py-3.5">Verified Reps</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d9d1c3]">
                {entries.map((row) => (
                  <tr key={row.userId} className="hover:bg-[#f5f0e8]">
                    <td className="font-mono-num px-5 py-3.5 font-bold text-[#ff4d1c]">
                      #{row.rank}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-[#12100d]">
                      <Link
                        href={`/profile/view?u=${encodeURIComponent(row.username)}`}
                        className="hover:text-[#ff4d1c]"
                      >
                        {getFlagEmoji(row.country)} {row.username}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 font-mono-num text-xs text-[#5f5a52]">
                      {row.rankTitle}
                    </td>
                    <td className="font-mono-num px-5 py-3.5 font-bold text-[#12100d]">
                      {row.elo}
                    </td>
                    <td className="font-mono-num px-5 py-3.5 text-[#5f5a52]">{row.wins}</td>
                    <td className="font-mono-num px-5 py-3.5 text-[#5f5a52]">{row.winRate}%</td>
                    <td className="font-mono-num px-5 py-3.5 text-[#5f5a52]">
                      {row.verifiedReps}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

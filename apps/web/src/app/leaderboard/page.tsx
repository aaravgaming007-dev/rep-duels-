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
    <div className="mx-auto max-w-2xl space-y-5 px-5 py-6">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Trophy className="h-6 w-6 text-[#D9350B]" />
          <h1 className="font-display text-4xl font-bold text-[#F2EDE4]">
            Global <span className="italic text-[#D9350B]">Board</span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border border-[#3A342F] bg-[#231F1C] p-1">
            {(["GLOBAL", "WEEKLY", "MONTHLY"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`rounded-full px-3.5 py-1.5 font-mono-num text-[11px] uppercase transition ${
                  period === p ? "bg-[#F2EDE4] text-[#171412] font-semibold" : "text-[#D5CEC2]"
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="rounded-full border border-[#3A342F] bg-[#231F1C] px-3.5 py-2 font-mono-num text-[11px] text-[#F2EDE4] outline-none focus:border-[#D9350B]"
          >
            <option value="">ALL COUNTRIES</option>
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name} ({c.code})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card-espresso overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#D5CEC2]">Loading rankings...</div>
        ) : entries.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#D5CEC2]">
            No rankings available for this filter yet.
          </div>
        ) : (
          <div className="divide-y divide-[#3A342F]">
            {entries.map((row) => (
              <Link
                key={row.userId}
                href={`/profile/view?u=${encodeURIComponent(row.username)}`}
                className="flex items-center justify-between px-4 py-3.5 hover:bg-[#171412]"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono-num w-8 text-sm font-bold text-[#D9350B]">
                    #{row.rank}
                  </span>
                  <div>
                    <div className="text-sm font-bold text-[#F2EDE4]">
                      {getFlagEmoji(row.country)} {row.username}
                    </div>
                    <div className="font-mono-num text-[11px] text-[#D5CEC2]">
                      {row.wins}W · {row.winRate}% WIN · {row.verifiedReps} REPS
                    </div>
                  </div>
                </div>
                <span className="font-mono-num rounded-full bg-[#171412] border border-[#3A342F] px-3 py-1 text-xs font-bold text-[#F2EDE4]">
                  {row.elo} ELO
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Activity, ArrowRight, Camera, Cpu, Globe, ShieldCheck, Swords, Trophy, Video } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getFlagEmoji } from "@/components/CountryFlag";

interface LeaderboardPreviewRow {
  rank: number;
  userId: string;
  username: string;
  country: string;
  elo: number;
  wins: number;
  winRate: number;
  verifiedReps: number;
}

export default function LandingPage() {
  const { user } = useAuth();
  const [leaders, setLeaders] = useState<LeaderboardPreviewRow[]>([]);
  const [leadersLoading, setLeadersLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ entries: LeaderboardPreviewRow[] }>("/api/leaderboard?period=GLOBAL&limit=5")
      .then((res) => setLeaders(res.entries))
      .catch(() => setLeaders([]))
      .finally(() => setLeadersLoading(false));
  }, []);

  return (
    <div className="relative overflow-hidden bg-[#f5f0e8] text-[#12100d]">
      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 lg:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="mb-5 inline-flex items-center gap-2 rounded-[2px] border border-[#12100d] bg-[#12100d] px-3 py-1 font-mono-num text-[11px] font-medium uppercase tracking-widest text-[#f5f0e8]">
              <span className="h-2 w-2 rounded-full bg-[#ff4d1c]" />
              PUSHUP DUELS / SEASON 01
            </div>

            <h1 className="font-display text-5xl uppercase leading-[0.95] tracking-tight text-[#12100d] sm:text-7xl">
              Counting
              <br />
              alone is how
              <br />
              <span className="text-[#ff4d1c]">you quit.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#5f5a52] sm:text-lg">
              RepDuels puts a real opponent on the other end of the clock. Same floor, same target,
              no negotiating with yourself.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href={user ? "/matchmaking" : "/auth/register"}
                className="btn-repduel inline-flex items-center gap-2.5 px-7 py-3.5 text-sm uppercase tracking-wider"
              >
                <Swords className="h-4 w-4" />
                {user ? "Enter Matchmaking" : "Enter a Duel"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              {!user && (
                <Link
                  href="/auth/login"
                  className="inline-flex items-center gap-2 rounded-[2px] border border-[#12100d] bg-[#fbf8f2] px-6 py-3.5 text-sm font-bold text-[#12100d] transition hover:bg-[#efe8dc]"
                >
                  Sign In
                </Link>
              )}
            </div>

            <div className="mt-10 flex flex-wrap gap-6 border-t border-[#d9d1c3] pt-6 font-mono-num text-xs uppercase tracking-widest text-[#5f5a52]">
              <span>iOS + ANDROID</span>
              <span>•</span>
              <span>AI POSE VERIFIED</span>
              <span>•</span>
              <span>LIVE WEBRTC</span>
            </div>
          </div>

          {/* Live Match Feed Preview Card (matching repduels.octadevs.fun) */}
          <div className="lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="panel-ink p-6 shadow-xl"
            >
              <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3 font-mono-num text-xs">
                <span className="flex items-center gap-2 uppercase tracking-widest text-[#f5f0e8]/80">
                  <span className="h-2 w-2 rounded-full bg-[#ff4d1c] animate-pulse" />
                  LIVE MATCH FEED
                </span>
                <span className="text-[#ff4d1c]">DUEL / 0142</span>
              </div>

              <div className="mb-1 font-display text-2xl uppercase tracking-wide text-[#f5f0e8]">
                YOU <em className="text-[#ff4d1c] not-italic">VS</em> MARCUS K.
              </div>
              <div className="mb-5 font-mono-num text-xs uppercase tracking-wider text-[#8a847a]">
                LONDON · 60 SEC · PUSH-UP DUEL
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-[2px] border border-white/10 bg-[#12100d] p-4">
                  <div className="flex items-center justify-between font-mono-num text-xs text-[#8a847a]">
                    <span className="font-bold text-[#f5f0e8]">YOU</span>
                    <span className="text-emerald-400">98% AI</span>
                  </div>
                  <motion.div
                    animate={{ scale: [1, 1.06, 1] }}
                    transition={{ duration: 1.8, repeat: Infinity }}
                    className="font-mono-num my-4 text-5xl font-bold text-[#f5f0e8]"
                  >
                    42
                  </motion.div>
                  <div className="font-mono-num text-[11px] uppercase text-emerald-400">
                    clean reps
                  </div>
                </div>

                <div className="rounded-[2px] border border-[#ff4d1c]/40 bg-[#12100d] p-4">
                  <div className="flex items-center justify-between font-mono-num text-xs text-[#8a847a]">
                    <span className="font-bold text-[#f5f0e8]">MARCUS K.</span>
                    <span className="text-emerald-400">96% AI</span>
                  </div>
                  <motion.div
                    animate={{ scale: [1, 1.04, 1] }}
                    transition={{ duration: 2.1, repeat: Infinity }}
                    className="font-mono-num my-4 text-5xl font-bold text-[#ff4d1c]"
                  >
                    38
                  </motion.div>
                  <div className="font-mono-num text-[11px] uppercase text-[#ff4d1c]">
                    clean reps
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 font-mono-num text-xs text-[#8a847a]">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  Browser-side CV • Zero video stored
                </span>
                <span className="text-[#f5f0e8]">12ms RTT</span>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="border-t border-[#d9d1c3] bg-[#efe8dc] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-12">
            <h2 className="font-display text-4xl uppercase text-[#12100d]">HOW IT WORKS</h2>
            <p className="mt-2 text-[#5f5a52]">
              From matchmaking queue to verified victory in under two minutes.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-4">
            {[
              {
                step: "01",
                title: "Enter Queue",
                desc: "Join real-time matchmaking and get paired with an active opponent.",
                icon: Swords,
              },
              {
                step: "02",
                title: "Camera Check",
                desc: "Grant camera access. AI validates your full-body push-up framing.",
                icon: Camera,
              },
              {
                step: "03",
                title: "Live 1v1 Duel",
                desc: "MediaPipe tracks your elbow angles and plank alignment in real time.",
                icon: Activity,
              },
              {
                step: "04",
                title: "Ranked Results",
                desc: "Server verifies every rep, updates ELO, and crowns the winner.",
                icon: Trophy,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="panel-paper p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="font-mono-num text-xs font-bold text-[#ff4d1c]">
                      {item.step}
                    </span>
                    <Icon className="h-5 w-5 text-[#12100d]" />
                  </div>
                  <h3 className="font-display text-xl uppercase text-[#12100d]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5f5a52]">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-[#d9d1c3] bg-[#f5f0e8] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="panel-paper p-6">
              <Cpu className="mb-4 h-7 w-7 text-[#ff4d1c]" />
              <h3 className="font-display text-2xl uppercase text-[#12100d]">
                Real Biomechanical CV
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5f5a52]">
                Powered by MediaPipe Pose Landmarker. Tracks shoulders, elbows, wrists, hips, and
                ankles to enforce full depth and plank alignment.
              </p>
            </div>
            <div className="panel-paper p-6">
              <Video className="mb-4 h-7 w-7 text-[#ff4d1c]" />
              <h3 className="font-display text-2xl uppercase text-[#12100d]">
                WebRTC Split-Screen
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5f5a52]">
                Low-latency peer-to-peer video lets you see your opponent live while keeping video
                streams private and unrecorded.
              </p>
            </div>
            <div className="panel-paper p-6">
              <Globe className="mb-4 h-7 w-7 text-[#ff4d1c]" />
              <h3 className="font-display text-2xl uppercase text-[#12100d]">
                Global ELO & Countries
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5f5a52]">
                Climb global, weekly, monthly, and country leaderboards. Earn verified achievements
                and defend your rank.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Leaderboard Preview */}
      <section className="border-t border-[#d9d1c3] bg-[#efe8dc] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-4xl uppercase text-[#12100d]">
                GLOBAL TOP DUELISTS
              </h2>
              <p className="mt-1 text-sm text-[#5f5a52]">Live rankings from verified matches.</p>
            </div>
            <Link
              href="/leaderboard"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#ff4d1c] hover:underline"
            >
              View Full Leaderboard <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="panel-paper overflow-hidden">
            {leadersLoading ? (
              <div className="p-8 text-center text-sm text-[#5f5a52]">Loading rankings...</div>
            ) : leaders.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#5f5a52]">
                No ranked matches completed yet. Be the first to claim #1!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#d9d1c3] bg-[#f5f0e8] font-mono-num text-xs uppercase tracking-wider text-[#5f5a52]">
                    <tr>
                      <th className="px-5 py-3.5">Rank</th>
                      <th className="px-5 py-3.5">Duelist</th>
                      <th className="px-5 py-3.5">ELO</th>
                      <th className="px-5 py-3.5">Wins</th>
                      <th className="px-5 py-3.5">Win Rate</th>
                      <th className="px-5 py-3.5">Verified Reps</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d9d1c3]">
                    {leaders.map((row) => (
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
                        <td className="font-mono-num px-5 py-3.5 text-[#12100d]">{row.elo}</td>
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
      </section>
    </div>
  );
}

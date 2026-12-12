"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, LogOut, Menu, Settings, Swords, Trophy, User, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getFlagEmoji } from "./CountryFlag";

export function Navbar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (pathname?.startsWith("/duel")) {
    return null;
  }

  const navLinks = user
    ? [
        { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { href: "/matchmaking", label: "Find Duel", icon: Swords },
        { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
        { href: "/profile", label: "Profile", icon: User },
        { href: "/settings", label: "Settings", icon: Settings },
      ]
    : [{ href: "/leaderboard", label: "Leaderboard", icon: Trophy }];

  return (
    <>
      {/* Editorial Top Ticker matching repduels.octadevs.fun */}
      <div className="overflow-hidden border-b border-[#12100d] bg-[#12100d] py-1.5 text-[11px] font-mono-num uppercase tracking-widest text-[#f5f0e8]">
        <div className="ticker-animate whitespace-nowrap">
          <span className="px-4">
            SEASON 01 <i className="text-[#ff4d1c] not-italic">✦</i> LIVE 1V1 PUSHUP DUELS{" "}
            <i className="text-[#ff4d1c] not-italic">✦</i> NO HALF REPS{" "}
            <i className="text-[#ff4d1c] not-italic">✦</i> AI POSE VERIFIED{" "}
            <i className="text-[#ff4d1c] not-italic">✦</i> FIND A RIVAL{" "}
            <i className="text-[#ff4d1c] not-italic">✦</i>
          </span>
          <span className="px-4">
            SEASON 01 <i className="text-[#ff4d1c] not-italic">✦</i> LIVE 1V1 PUSHUP DUELS{" "}
            <i className="text-[#ff4d1c] not-italic">✦</i> NO HALF REPS{" "}
            <i className="text-[#ff4d1c] not-italic">✦</i> AI POSE VERIFIED{" "}
            <i className="text-[#ff4d1c] not-italic">✦</i> FIND A RIVAL{" "}
            <i className="text-[#ff4d1c] not-italic">✦</i>
          </span>
        </div>
      </div>

      <header className="sticky top-0 z-50 border-b border-[#d9d1c3] bg-[#f5f0e8]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-[2px] bg-[#12100d] p-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/mark-light.png" alt="RepDuels" className="h-full w-full object-contain" />
            </div>
            <span className="font-display text-2xl tracking-wider text-[#12100d]">
              REP<span className="text-[#ff4d1c]">DUELS</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden items-center gap-1 md:flex">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 rounded-[2px] px-3.5 py-2 text-sm font-semibold transition ${
                    active
                      ? "bg-[#12100d] text-[#f5f0e8]"
                      : "text-[#5f5a52] hover:bg-[#efe8dc] hover:text-[#12100d]"
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? "text-[#ff4d1c]" : ""}`} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <>
                <Link
                  href="/profile"
                  className="flex items-center gap-2 rounded-[2px] border border-[#bfb5a2] bg-[#fbf8f2] px-3 py-1.5 text-sm hover:border-[#12100d]"
                >
                  <span>{getFlagEmoji(user.profile.country)}</span>
                  <span className="font-bold text-[#12100d]">{user.profile.username}</span>
                  <span className="font-mono-num text-xs font-medium text-[#ff4d1c]">
                    {user.profile.elo} ELO
                  </span>
                </Link>
                <button
                  onClick={logout}
                  title="Sign out"
                  className="rounded-[2px] border border-[#bfb5a2] p-2 text-[#5f5a52] transition hover:border-[#ff4d1c] hover:text-[#ff4d1c]"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className="rounded-[2px] px-4 py-2 text-sm font-semibold text-[#12100d] transition hover:bg-[#efe8dc]"
                >
                  Log In
                </Link>
                <Link
                  href="/auth/register"
                  className="btn-repduel px-4 py-2 text-sm uppercase tracking-wider"
                >
                  Enter a Duel ↗
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-[2px] border border-[#bfb5a2] p-2 text-[#12100d] md:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-[#d9d1c3] bg-[#f5f0e8] px-4 py-4 md:hidden">
            <div className="flex flex-col gap-2">
              {navLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-[2px] px-3 py-2.5 text-sm font-semibold text-[#12100d] hover:bg-[#efe8dc]"
                  >
                    <Icon className="h-4 w-4 text-[#ff4d1c]" />
                    {item.label}
                  </Link>
                );
              })}
              {user ? (
                <button
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="mt-2 flex items-center gap-3 rounded-[2px] border border-[#bfb5a2] px-3 py-2.5 text-sm font-semibold text-[#12100d]"
                >
                  <LogOut className="h-4 w-4 text-[#ff4d1c]" />
                  Sign Out
                </button>
              ) : (
                <div className="mt-2 flex flex-col gap-2">
                  <Link
                    href="/auth/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-[2px] border border-[#12100d] px-4 py-2.5 text-center text-sm font-semibold text-[#12100d]"
                  >
                    Log In
                  </Link>
                  <Link
                    href="/auth/register"
                    onClick={() => setMobileOpen(false)}
                    className="btn-repduel px-4 py-2.5 text-center text-sm uppercase"
                  >
                    Enter a Duel ↗
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}

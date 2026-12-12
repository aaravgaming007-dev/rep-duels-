"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Settings } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export function Navbar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  if (pathname?.startsWith("/duel") || pathname?.startsWith("/practice")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[#3A342F] bg-[#171412]/90 px-5 py-4 backdrop-blur-md">
      <div className="flex items-center justify-between gap-3">
        <Link href={user ? "/dashboard" : "/"} className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#3A342F] bg-[#F2EDE4] p-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/mark-light.png" alt="RepDuels" className="h-full w-full object-contain invert" />
          </div>
          <div className="flex flex-col">
            <span className="font-mono-num text-[11px] uppercase tracking-widest text-[#D5CEC2]">
              SEASON 01 · {user ? `@${user.profile.username}` : "REPDUELS"}
            </span>
            <span className="font-display text-2xl font-bold leading-none text-[#F2EDE4]">
              The <span className="italic text-[#D9350B]">Arena</span>
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <span className="font-mono-num inline-flex items-center rounded-full bg-[#F2EDE4] px-3.5 py-1.5 text-xs font-semibold uppercase text-[#171412]">
                ELO {user.profile.elo.toLocaleString()}
              </span>
              <Link
                href="/settings"
                aria-label="Settings"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#3A342F] bg-[#231F1C] text-[#D5CEC2] hover:border-[#F2EDE4] hover:text-[#F2EDE4]"
              >
                <Settings className="h-4 w-4" />
              </Link>
              <button
                onClick={logout}
                aria-label="Sign out"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#3A342F] bg-[#231F1C] text-[#D5CEC2] hover:border-[#D9350B] hover:text-[#D9350B]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/auth/login"
                className="rounded-full border border-[#3A342F] px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#F2EDE4] hover:border-[#F2EDE4]"
              >
                Log In
              </Link>
              <Link
                href="/auth/register"
                className="btn-vermilion px-4 py-1.5 text-xs uppercase tracking-wider"
              >
                Join
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

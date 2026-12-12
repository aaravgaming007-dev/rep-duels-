"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dumbbell, Swords, Trophy, User, Zap } from "lucide-react";

export function FloatingDock() {
  const pathname = usePathname();

  if (pathname?.startsWith("/duel") || pathname?.startsWith("/practice")) {
    return null;
  }

  const items = [
    { href: "/dashboard", label: "Arena", icon: Zap },
    { href: "/practice", label: "Practice", icon: Dumbbell },
    { href: "/matchmaking", label: "Duel", icon: Swords },
    { href: "/leaderboard", label: "Board", icon: Trophy },
    { href: "/profile", label: "Profile", icon: User },
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-4 left-1/2 z-40 grid w-[calc(100%-2rem)] max-w-md -translate-x-1/2 grid-cols-5 gap-1 rounded-full border border-[#3A342F] bg-[#231F1C]/85 p-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.55)] backdrop-blur-xl"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-full py-2 transition-colors ${
              active
                ? "bg-[#F2EDE4] text-[#171412]"
                : "text-[#D5CEC2] hover:text-[#F2EDE4]"
            }`}
          >
            <Icon className="h-4 w-4" />
            <span className="font-mono-num text-[10px] font-medium uppercase tracking-wider">
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

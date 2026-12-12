import type { Metadata } from "next";
import { Cormorant_Garamond, Lato, Spline_Sans_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";
import { FloatingDock } from "@/components/FloatingDock";

const cormorant = Cormorant_Garamond({
  weight: ["600", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-display",
});

const lato = Lato({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-body",
});

const splineMono = Spline_Sans_Mono({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "RepDuels — Pushups with a witness",
  description:
    "RepDuels turns pushups into live 1v1 duels and AI-verified solo practice. Real rivals, verified reps, and a scoreboard that keeps score.",
  icons: {
    icon: "/mark-light.png",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${lato.variable} ${splineMono.variable}`}
    >
      <body className="min-h-screen bg-[#171412] text-[#F2EDE4] antialiased">
        <AuthProvider>
          <div className="mx-auto flex min-h-screen max-w-5xl flex-col border-x border-[#3A342F]/50 bg-[#171412]">
            <Navbar />
            <main className="flex-1 pb-24">{children}</main>
            <FloatingDock />
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}

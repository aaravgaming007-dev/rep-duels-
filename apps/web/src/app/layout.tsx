import type { Metadata } from "next";
import { Anton, DM_Mono, DM_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";

const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-body" });
const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-display" });
const dmMono = DM_Mono({ weight: ["400", "500"], subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "RepDuels — Pushups with a witness",
  description:
    "RepDuels turns pushups into live 1v1 duels. Real rivals, verified reps, and a scoreboard that keeps score.",
  icons: {
    icon: "/mark-light.png",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${dmSans.variable} ${anton.variable} ${dmMono.variable}`}>
      <body className="min-h-screen bg-[#f5f0e8] text-[#12100d] antialiased">
        <AuthProvider>
          <Navbar />
          <main>{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}

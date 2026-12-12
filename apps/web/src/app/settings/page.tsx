"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, CheckCircle2, Loader2, Shield, Volume2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { COUNTRIES } from "@/components/CountryFlag";

export default function SettingsPage() {
  const router = useRouter();
  const { user, loading, refreshUser } = useAuth();

  const [username, setUsername] = useState("");
  const [country, setCountry] = useState("US");
  const [bio, setBio] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [publicProfile, setPublicProfile] = useState(true);
  const [preferredDuration, setPreferredDuration] = useState(60);
  const [theme, setTheme] = useState<"dark-crimson" | "obsidian">("dark-crimson");

  const [cameraStatus, setCameraStatus] = useState<string>("Not checked");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/auth/login");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    setUsername(user.profile.username);
    setCountry(user.profile.country);
    setBio(user.profile.bio ?? "");
    setSoundEnabled(user.settings.soundEnabled);
    setNotificationsEnabled(user.settings.notificationsEnabled);
    setPublicProfile(user.settings.publicProfile);
    setPreferredDuration(user.settings.preferredDuration);
    setTheme(user.settings.theme === "obsidian" ? "obsidian" : "dark-crimson");
  }, [user]);

  const checkCameraPermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((t) => t.stop());
      setCameraStatus("Granted & Ready");
    } catch {
      setCameraStatus("Denied or Unavailable");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    setErrorMsg(null);
    try {
      await apiFetch("/api/users/profile", {
        method: "PUT",
        body: JSON.stringify({ username, country, bio }),
      });
      await apiFetch("/api/users/settings", {
        method: "PUT",
        body: JSON.stringify({
          soundEnabled,
          notificationsEnabled,
          publicProfile,
          preferredDuration,
          theme,
        }),
      });
      await refreshUser();
      setSavedMsg("Settings saved.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !user) {
    return <div className="p-12 text-center text-sm text-[#5f5a52]">Loading settings...</div>;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-display mb-6 text-4xl uppercase text-[#12100d]">SETTINGS</h1>

      {savedMsg && (
        <div className="mb-4 flex items-center gap-2 rounded-[2px] border border-emerald-600 bg-emerald-600/10 px-4 py-3 text-sm font-medium text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          {savedMsg}
        </div>
      )}
      {errorMsg && (
        <div className="mb-4 rounded-[2px] border border-[#ff4d1c] bg-[#ff4d1c]/10 px-4 py-3 text-sm font-medium text-[#ff4d1c]">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="panel-paper space-y-4 p-6">
          <h2 className="font-display text-2xl uppercase text-[#12100d]">Account & Profile</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block font-mono-num text-xs uppercase text-[#5f5a52]">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-[2px] border border-[#bfb5a2] bg-[#f5f0e8] px-4 py-2.5 text-sm text-[#12100d] outline-none focus:border-[#ff4d1c]"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-mono-num text-xs uppercase text-[#5f5a52]">
                Country
              </label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full rounded-[2px] border border-[#bfb5a2] bg-[#f5f0e8] px-4 py-2.5 text-sm text-[#12100d] outline-none focus:border-[#ff4d1c]"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block font-mono-num text-xs uppercase text-[#5f5a52]">
              Bio
            </label>
            <textarea
              rows={2}
              maxLength={240}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-[2px] border border-[#bfb5a2] bg-[#f5f0e8] px-4 py-2.5 text-sm text-[#12100d] outline-none focus:border-[#ff4d1c]"
            />
          </div>
        </div>

        <div className="panel-paper space-y-4 p-6">
          <div className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-[#ff4d1c]" />
            <h2 className="font-display text-2xl uppercase text-[#12100d]">Camera & Privacy</h2>
          </div>
          <p className="text-xs leading-relaxed text-[#5f5a52]">
            RepDuels processes pose landmarks locally in your browser/app using MediaPipe. Video
            streams are transmitted peer-to-peer via WebRTC during live duels and are never recorded
            or stored on our servers.
          </p>
          <div className="flex items-center justify-between rounded-[2px] border border-[#d9d1c3] bg-[#f5f0e8] px-4 py-3">
            <span className="text-sm text-[#5f5a52]">
              Camera Status: <strong className="text-[#12100d]">{cameraStatus}</strong>
            </span>
            <button
              type="button"
              onClick={checkCameraPermission}
              className="rounded-[2px] border border-[#12100d] px-3 py-1.5 text-xs font-bold text-[#12100d] hover:border-[#ff4d1c] hover:text-[#ff4d1c]"
            >
              Test Camera
            </button>
          </div>
          <label className="flex items-center justify-between text-sm text-[#12100d]">
            <span className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#5f5a52]" />
              Public Profile & Leaderboard Visibility
            </span>
            <input
              type="checkbox"
              checked={publicProfile}
              onChange={(e) => setPublicProfile(e.target.checked)}
              className="h-4 w-4 accent-[#ff4d1c]"
            />
          </label>
        </div>

        <div className="panel-paper space-y-4 p-6">
          <div className="flex items-center gap-2">
            <Volume2 className="h-5 w-5 text-[#ff4d1c]" />
            <h2 className="font-display text-2xl uppercase text-[#12100d]">Preferences</h2>
          </div>
          <label className="flex items-center justify-between text-sm text-[#12100d]">
            <span>Arena Sound Effects (Countdown & Rep Cues)</span>
            <input
              type="checkbox"
              checked={soundEnabled}
              onChange={(e) => setSoundEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#ff4d1c]"
            />
          </label>
          <label className="flex items-center justify-between text-sm text-[#12100d]">
            <span>Match & Rank Notifications</span>
            <input
              type="checkbox"
              checked={notificationsEnabled}
              onChange={(e) => setNotificationsEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#ff4d1c]"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block font-mono-num text-xs uppercase text-[#5f5a52]">
                Preferred Duel Duration
              </label>
              <select
                value={preferredDuration}
                onChange={(e) => setPreferredDuration(Number(e.target.value))}
                className="w-full rounded-[2px] border border-[#bfb5a2] bg-[#f5f0e8] px-4 py-2.5 text-sm text-[#12100d]"
              >
                <option value={30}>30 Seconds (Blitz)</option>
                <option value={60}>60 Seconds (Standard)</option>
                <option value={90}>90 Seconds (Endurance)</option>
                <option value={120}>120 Seconds (Titan)</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block font-mono-num text-xs uppercase text-[#5f5a52]">
                Arena Theme
              </label>
              <select
                value={theme}
                onChange={(e) =>
                  setTheme(e.target.value === "obsidian" ? "obsidian" : "dark-crimson")
                }
                className="w-full rounded-[2px] border border-[#bfb5a2] bg-[#f5f0e8] px-4 py-2.5 text-sm text-[#12100d]"
              >
                <option value="dark-crimson">RepDuels Editorial (Default)</option>
                <option value="obsidian">Obsidian</option>
              </select>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="btn-repduel flex items-center justify-center gap-2 px-6 py-3.5 text-sm uppercase tracking-wider disabled:opacity-50"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Save Settings
        </button>
      </form>
    </div>
  );
}

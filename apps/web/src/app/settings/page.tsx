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
    return <div className="p-12 text-center text-sm text-[#D5CEC2]">Loading settings...</div>;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-5 py-6">
      <h1 className="font-display text-4xl font-bold text-[#F2EDE4]">
        Arena <span className="italic text-[#D9350B]">Settings</span>
      </h1>

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#1F6B45] bg-[#1F6B45]/20 px-4 py-3 text-sm text-[#F2EDE4]">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {savedMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-2xl border border-[#D9350B] bg-[#D9350B]/15 px-4 py-3 text-sm text-[#F2EDE4]">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        <div className="card-espresso space-y-4 p-5">
          <h2 className="font-display text-2xl font-bold text-[#F2EDE4]">Account & Profile</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block font-mono-num text-[11px] uppercase text-[#D5CEC2]">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-2xl border border-[#3A342F] bg-[#171412] px-4 py-2.5 text-sm text-[#F2EDE4] outline-none focus:border-[#D9350B]"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-mono-num text-[11px] uppercase text-[#D5CEC2]">
                Country
              </label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full rounded-2xl border border-[#3A342F] bg-[#171412] px-4 py-2.5 text-sm text-[#F2EDE4] outline-none focus:border-[#D9350B]"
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
            <label className="mb-1.5 block font-mono-num text-[11px] uppercase text-[#D5CEC2]">
              Bio
            </label>
            <textarea
              rows={2}
              maxLength={240}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-2xl border border-[#3A342F] bg-[#171412] px-4 py-2.5 text-sm text-[#F2EDE4] outline-none focus:border-[#D9350B]"
            />
          </div>
        </div>

        <div className="card-espresso space-y-4 p-5">
          <div className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-[#D9350B]" />
            <h2 className="font-display text-2xl font-bold text-[#F2EDE4]">Camera & Privacy</h2>
          </div>
          <p className="text-xs leading-relaxed text-[#D5CEC2]">
            RepDuels processes pose landmarks locally on your device using MediaPipe. Video streams
            are peer-to-peer via WebRTC during live duels and are never recorded or stored.
          </p>
          <div className="flex items-center justify-between rounded-2xl border border-[#3A342F] bg-[#171412] px-4 py-3">
            <span className="text-xs text-[#D5CEC2]">
              Camera Status: <strong className="text-[#F2EDE4]">{cameraStatus}</strong>
            </span>
            <button
              type="button"
              onClick={checkCameraPermission}
              className="rounded-full border border-[#3A342F] px-3.5 py-1.5 font-mono-num text-[11px] uppercase text-[#F2EDE4] hover:border-[#D9350B]"
            >
              Test Camera
            </button>
          </div>
          <label className="flex items-center justify-between text-sm text-[#F2EDE4]">
            <span className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#D5CEC2]" />
              Public Profile & Leaderboard Visibility
            </span>
            <input
              type="checkbox"
              checked={publicProfile}
              onChange={(e) => setPublicProfile(e.target.checked)}
              className="h-4 w-4 accent-[#D9350B]"
            />
          </label>
        </div>

        <div className="card-espresso space-y-4 p-5">
          <div className="flex items-center gap-2">
            <Volume2 className="h-5 w-5 text-[#D9350B]" />
            <h2 className="font-display text-2xl font-bold text-[#F2EDE4]">Preferences</h2>
          </div>
          <label className="flex items-center justify-between text-sm text-[#F2EDE4]">
            <span>Arena Sound Effects</span>
            <input
              type="checkbox"
              checked={soundEnabled}
              onChange={(e) => setSoundEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#D9350B]"
            />
          </label>
          <label className="flex items-center justify-between text-sm text-[#F2EDE4]">
            <span>Match & Rank Notifications</span>
            <input
              type="checkbox"
              checked={notificationsEnabled}
              onChange={(e) => setNotificationsEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#D9350B]"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block font-mono-num text-[11px] uppercase text-[#D5CEC2]">
                Preferred Duel Duration
              </label>
              <select
                value={preferredDuration}
                onChange={(e) => setPreferredDuration(Number(e.target.value))}
                className="w-full rounded-2xl border border-[#3A342F] bg-[#171412] px-4 py-2.5 text-sm text-[#F2EDE4]"
              >
                <option value={60}>1 Minute</option>
                <option value={120}>2 Minutes</option>
                <option value={300}>5 Minutes</option>
                <option value={600}>10 Minutes</option>
                <option value={900}>15 Minutes</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block font-mono-num text-[11px] uppercase text-[#D5CEC2]">
                Arena Theme
              </label>
              <select
                value={theme}
                onChange={(e) =>
                  setTheme(e.target.value === "obsidian" ? "obsidian" : "dark-crimson")
                }
                className="w-full rounded-2xl border border-[#3A342F] bg-[#171412] px-4 py-2.5 text-sm text-[#F2EDE4]"
              >
                <option value="dark-crimson">Espresso Gallery (Default)</option>
                <option value="obsidian">Obsidian</option>
              </select>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="btn-vermilion flex w-full items-center justify-center gap-2 px-6 py-3.5 text-sm uppercase tracking-wider disabled:opacity-50"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Save Settings
        </button>
      </form>
    </div>
  );
}

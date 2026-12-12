import { PushUpType } from "./cv/pushup-detector";

export interface OfflinePracticeRecord {
  id: string;
  pushupType: PushUpType;
  reps: number;
  durationSeconds: number;
  avgConfidence: number;
  createdAt: string;
}

const STORAGE_KEY = "repduels_offline_sessions";

export function getOfflineSessions(): OfflinePracticeRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as OfflinePracticeRecord[];
  } catch {
    return [];
  }
}

export function saveOfflineSession(record: Omit<OfflinePracticeRecord, "id" | "createdAt">): OfflinePracticeRecord {
  const entry: OfflinePracticeRecord = {
    ...record,
    id: `solo_${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  if (typeof window !== "undefined") {
    const existing = getOfflineSessions();
    const updated = [entry, ...existing].slice(0, 30);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }
  return entry;
}

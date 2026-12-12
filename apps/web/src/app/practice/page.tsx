"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, CheckCircle2, LogOut } from "lucide-react";
import { PushUpState } from "@repduel/shared";
import { drawPoseSkeleton, getPoseLandmarker } from "@/lib/cv/mediapipe-pose";
import { PushUpDetector, PushUpType } from "@/lib/cv/pushup-detector";
import { saveOfflineSession } from "@/lib/practice-storage";

const DURATION_OPTIONS = [
  { label: "1 Min", seconds: 60 },
  { label: "2 Min", seconds: 120 },
  { label: "5 Min", seconds: 300 },
  { label: "10 Min", seconds: 600 },
  { label: "15 Min", seconds: 900 },
];

function OfflinePracticeInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialType: PushUpType =
    searchParams.get("type") === "KNEE" ? "KNEE" : "NORMAL";
  const initialDuration = Number(searchParams.get("duration") ?? 60) || 60;

  const [pushupType, setPushupType] = useState<PushUpType>(initialType);
  const [durationSeconds, setDurationSeconds] = useState<number>(initialDuration);
  const [timeRemaining, setTimeRemaining] = useState<number>(initialDuration);
  const [active, setActive] = useState(false);
  const [reps, setReps] = useState(0);
  const [poseState, setPoseState] = useState<PushUpState>("UP_POSITION");
  const [confidence, setConfidence] = useState(0);
  const [framingIssue, setFramingIssue] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<PushUpDetector>(new PushUpDetector(initialType));
  const rafRef = useRef<number | null>(null);
  const activeRef = useRef(false);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    detectorRef.current.setPushUpType(pushupType);
  }, [pushupType]);

  // Countdown timer when active
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          setActive(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [active]);

  // Camera + MediaPipe loop
  useEffect(() => {
    let cancelled = false;

    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraError(null);

        const landmarker = await getPoseLandmarker();
        if (cancelled) return;

        let lastTime = -1;
        const loop = () => {
          if (cancelled) return;
          const video = videoRef.current;
          const canvas = canvasRef.current;

          if (video && canvas && video.readyState >= 2) {
            if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
              canvas.width = video.videoWidth || 640;
              canvas.height = video.videoHeight || 480;
            }
            if (video.currentTime !== lastTime) {
              lastTime = video.currentTime;
              const result = landmarker.detectForVideo(video, performance.now());
              const landmarks = result.landmarks?.[0] ?? [];

              const analysis = detectorRef.current.processLandmarks(landmarks, Date.now());
              setPoseState(analysis.state);
              setConfidence(analysis.confidence);
              setFramingIssue(analysis.framingIssue);
              if (activeRef.current) {
                setReps(analysis.repCount);
              }

              const ctx = canvas.getContext("2d");
              if (ctx) {
                drawPoseSkeleton(ctx, landmarks, canvas.width, canvas.height, analysis.framingValid);
              }
            }
          }
          rafRef.current = requestAnimationFrame(loop);
        };
        rafRef.current = requestAnimationFrame(loop);
      } catch (err) {
        setCameraError(
          err instanceof Error ? `Camera error: ${err.message}` : "Camera permission denied"
        );
      }
    }

    void startCamera();
    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const startSession = () => {
    detectorRef.current.reset();
    setReps(0);
    setTimeRemaining(durationSeconds);
    setSavedNotice(null);
    setActive(true);
  };

  const finishAndSave = () => {
    setActive(false);
    const elapsed = Math.max(1, durationSeconds - timeRemaining);
    saveOfflineSession({
      pushupType,
      reps,
      durationSeconds: elapsed,
      avgConfidence: confidence,
    });
    setSavedNotice(`Saved ${reps} ${pushupType.toLowerCase()} push-ups!`);
  };

  const mm = String(Math.floor(timeRemaining / 60)).padStart(2, "0");
  const ss = String(timeRemaining % 60).padStart(2, "0");

  return (
    <main className="relative mx-auto flex min-h-screen max-w-md flex-col justify-between overflow-hidden border-x border-[#3A342F] bg-[#171412] p-5">
      {/* Live Camera + Skeleton Viewfinder */}
      <video
        ref={videoRef}
        muted
        playsInline
        className="pointer-events-none absolute inset-0 h-full w-full -scale-x-100 object-cover opacity-70"
      />
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 h-full w-full -scale-x-100 object-cover"
      />
      <div className="pointer-events-none absolute inset-0 bg-[#171412]/40" />

      {/* Gallery Corner Reticles */}
      <div className="pointer-events-none absolute left-4 top-4 h-7 w-7 rounded-tl-sm border-l-2 border-t-2 border-[#D9350B]" />
      <div className="pointer-events-none absolute right-4 top-4 h-7 w-7 rounded-tr-sm border-r-2 border-t-2 border-[#D9350B]" />
      <div className="pointer-events-none absolute bottom-4 left-4 h-7 w-7 rounded-bl-sm border-b-2 border-l-2 border-[#F2EDE4]/70" />
      <div className="pointer-events-none absolute bottom-4 right-4 h-7 w-7 rounded-br-sm border-b-2 border-r-2 border-[#F2EDE4]/70" />

      {/* Top Frosted Glass Telemetry Bar */}
      <header className="relative z-10 flex items-center justify-between gap-2 pt-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#F2EDE4]/20 bg-[#171412]/75 px-3 py-1.5 backdrop-blur-xl">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#D9350B] animate-live" />
          <span className="font-mono-num text-[11px] uppercase text-[#F2EDE4]">
            {Math.round(confidence * 100)}% AI
          </span>
        </div>

        <button
          type="button"
          onClick={() => setPushupType((t) => (t === "NORMAL" ? "KNEE" : "NORMAL"))}
          className="rounded-full border border-[#F2EDE4]/20 bg-[#171412]/75 px-3 py-1.5 font-mono-num text-[11px] uppercase text-[#F2EDE4] backdrop-blur-xl hover:border-[#D9350B]"
        >
          {pushupType} PUSHUPS
        </button>

        <div className="flex items-center gap-2">
          <span className="rounded-full border border-[#F2EDE4]/20 bg-[#171412]/75 px-3 py-1.5 font-mono-num text-xs uppercase text-[#F2EDE4] backdrop-blur-xl tabular-nums">
            {mm}:{ss}
          </span>
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            aria-label="Exit practice"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#F2EDE4]/20 bg-[#171412]/75 text-[#F2EDE4] backdrop-blur-xl"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Center Serif Rep Counter */}
      <section className="relative z-10 my-auto flex flex-col items-center justify-center gap-3 py-8 text-center">
        {cameraError ? (
          <div className="rounded-2xl border border-[#D9350B] bg-[#171412]/90 p-5 text-center">
            <AlertTriangle className="mx-auto mb-2 h-7 w-7 text-[#D9350B]" />
            <p className="text-sm text-[#F2EDE4]">{cameraError}</p>
          </div>
        ) : (
          <>
            <span className="font-mono-num text-xs uppercase tracking-widest text-[#F2EDE4]">
              OFFLINE SOLO · {pushupType}
            </span>
            <div className="rounded-2xl border border-[#F2EDE4]/20 bg-[#171412]/70 px-10 py-5 backdrop-blur-xl">
              <h1 className="font-display text-6xl font-bold text-[#F2EDE4] tabular-nums">
                {reps}
                <span className="italic text-[#D9350B]"> reps</span>
              </h1>
            </div>
            <span className="rounded-full border border-[#D9350B] bg-[#171412]/80 px-4 py-1.5 font-mono-num text-xs uppercase text-[#F2EDE4] backdrop-blur-md">
              {framingIssue ? framingIssue : `✓ ${poseState}`}
            </span>
          </>
        )}
      </section>

      {/* Bottom Controls Card */}
      <footer className="relative z-10 flex flex-col gap-3 rounded-2xl border border-[#F2EDE4]/20 bg-[#171412]/80 p-4 backdrop-blur-xl">
        {savedNotice && (
          <div className="flex items-center justify-center gap-2 rounded-full bg-[#1F6B45] px-3 py-1.5 text-xs font-bold text-[#F7F3EC]">
            <CheckCircle2 className="h-4 w-4" />
            {savedNotice}
          </div>
        )}

        {!active && (
          <div className="grid grid-cols-5 gap-1">
            {DURATION_OPTIONS.map((d) => (
              <button
                key={d.seconds}
                type="button"
                onClick={() => {
                  setDurationSeconds(d.seconds);
                  setTimeRemaining(d.seconds);
                }}
                className={`rounded-full py-1.5 font-mono-num text-[11px] uppercase ${
                  durationSeconds === d.seconds
                    ? "bg-[#D9350B] text-white"
                    : "border border-[#3A342F] bg-[#231F1C] text-[#D5CEC2]"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          {!active ? (
            <button
              type="button"
              onClick={startSession}
              className="btn-vermilion col-span-2 py-3.5 text-xs uppercase tracking-wider"
            >
              Start {pushupType} Set ↗
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setActive(false)}
                className="rounded-full border border-[#3A342F] bg-[#231F1C] py-3 text-xs font-bold uppercase text-[#F2EDE4]"
              >
                Pause
              </button>
              <button
                type="button"
                onClick={finishAndSave}
                className="btn-vermilion py-3 text-xs uppercase tracking-wider"
              >
                Finish & Save ↗
              </button>
            </>
          )}
        </div>
      </footer>
    </main>
  );
}

export default function OfflinePracticePage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-[#D5CEC2]">Loading Practice...</div>}>
      <OfflinePracticeInner />
    </Suspense>
  );
}

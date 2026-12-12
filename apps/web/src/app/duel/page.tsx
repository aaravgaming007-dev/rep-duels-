"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, CheckCircle2, LogOut, Wifi, WifiOff } from "lucide-react";
import {
  MatchFoundPayload,
  MatchStateSnapshot,
  PushUpState,
  WebRTCSignalPayload,
} from "@repduel/shared";
import { useAuth } from "@/context/AuthContext";
import { getSocket } from "@/lib/socket/client";
import { createDuelPeerConnection } from "@/lib/webrtc/peer-connection";
import { drawPoseSkeleton, getPoseLandmarker } from "@/lib/cv/mediapipe-pose";
import { PushUpDetector } from "@/lib/cv/pushup-detector";
import { getFlagEmoji } from "@/components/CountryFlag";

function DuelArenaInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, loading } = useAuth();
  const matchId = searchParams.get("id") ?? "";

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<PushUpDetector>(new PushUpDetector("NORMAL"));
  const rafRef = useRef<number | null>(null);

  const [snapshot, setSnapshot] = useState<MatchStateSnapshot | null>(null);
  const [countdown, setCountdown] = useState<number>(5);
  const [timeRemaining, setTimeRemaining] = useState<number>(60);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [poseState, setPoseState] = useState<PushUpState>("UP_POSITION");
  const [aiConfidence, setAiConfidence] = useState<number>(0);
  const [framingIssue, setFramingIssue] = useState<string | null>(null);
  const [rtcState, setRtcState] = useState<RTCPeerConnectionState>("new");
  const [repWarning, setRepWarning] = useState<string | null>(null);
  const [hasSignaledReady, setHasSignaledReady] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/auth/login");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!user || !matchId) return;
    let cancelled = false;

    async function initCameraAndAI() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
          await localVideoRef.current.play();
        }
        setCameraReady(true);
        setCameraError(null);

        const landmarker = await getPoseLandmarker();
        if (cancelled) return;

        let lastVideoTime = -1;
        let lastTelemetrySent = 0;

        const detectFrame = () => {
          if (cancelled) return;
          const video = localVideoRef.current;
          const canvas = canvasRef.current;

          if (video && canvas && video.readyState >= 2) {
            if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
              canvas.width = video.videoWidth || 640;
              canvas.height = video.videoHeight || 480;
            }

            if (video.currentTime !== lastVideoTime) {
              lastVideoTime = video.currentTime;
              const result = landmarker.detectForVideo(video, performance.now());
              const landmarks = result.landmarks?.[0] ?? [];

              const analysis = detectorRef.current.processLandmarks(landmarks, Date.now());
              setPoseState(analysis.state);
              setAiConfidence(analysis.confidence);
              setFramingIssue(analysis.framingIssue);

              const ctx = canvas.getContext("2d");
              if (ctx) {
                drawPoseSkeleton(ctx, landmarks, canvas.width, canvas.height, analysis.framingValid);
              }

              const socket = getSocket();
              if (analysis.completedRep) {
                socket.emit("match:rep", {
                  matchId,
                  ...analysis.completedRep,
                });
              }

              if (Date.now() - lastTelemetrySent > 600) {
                lastTelemetrySent = Date.now();
                socket.emit("match:telemetry", {
                  matchId,
                  poseState: analysis.state,
                  confidence: analysis.confidence,
                  cameraReady: true,
                });
              }
            }
          }
          rafRef.current = requestAnimationFrame(detectFrame);
        };

        rafRef.current = requestAnimationFrame(detectFrame);
      } catch (err) {
        setCameraReady(false);
        setCameraError(
          err instanceof Error
            ? `Camera access failed: ${err.message}`
            : "Camera permission denied or unavailable"
        );
      }
    }

    void initCameraAndAI();

    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [user, matchId]);

  useEffect(() => {
    if (!user || !matchId) return;
    const socket = getSocket();

    socket.emit("match:join", { matchId });

    const onState = (data: MatchStateSnapshot) => {
      setSnapshot(data);
      if (data.status === "WAITING") {
        setTimeRemaining(data.durationSeconds);
      }
    };

    const onCountdown = (data: { secondsRemaining: number }) => setCountdown(data.secondsRemaining);
    const onTick = (data: { secondsRemaining: number }) => setTimeRemaining(data.secondsRemaining);
    const onRepRejected = (data: { reason: string }) => {
      setRepWarning(data.reason);
      setTimeout(() => setRepWarning(null), 2500);
    };
    const onCompleted = (data: MatchStateSnapshot) => {
      setSnapshot(data);
      router.push(`/results?id=${encodeURIComponent(matchId)}`);
    };

    const onSignal = async (signal: WebRTCSignalPayload) => {
      if (!signal.fromUserId || !localStreamRef.current) return;

      if (!pcRef.current) {
        pcRef.current = createDuelPeerConnection({
          matchId,
          targetUserId: signal.fromUserId,
          socket,
          localStream: localStreamRef.current,
          onRemoteStream: (stream) => {
            if (remoteVideoRef.current) {
              remoteVideoRef.current.srcObject = stream;
            }
          },
          onConnectionStateChange: setRtcState,
        });
      }

      const pc = pcRef.current;
      if (signal.type === "offer" && signal.sdp) {
        await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit("webrtc:signal", {
          matchId,
          targetUserId: signal.fromUserId,
          type: "answer",
          sdp: answer,
        });
      } else if (signal.type === "answer" && signal.sdp) {
        await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
      } else if (signal.type === "ice-candidate" && signal.candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
      }
    };

    socket.on("match:state", onState);
    socket.on("match:countdown", onCountdown);
    socket.on("match:tick", onTick);
    socket.on("match:rep_rejected", onRepRejected);
    socket.on("match:completed", onCompleted);
    socket.on("webrtc:signal", onSignal);

    return () => {
      socket.off("match:state", onState);
      socket.off("match:countdown", onCountdown);
      socket.off("match:tick", onTick);
      socket.off("match:rep_rejected", onRepRejected);
      socket.off("match:completed", onCompleted);
      socket.off("webrtc:signal", onSignal);
      pcRef.current?.close();
      pcRef.current = null;
    };
  }, [user, matchId, router]);

  useEffect(() => {
    if (!user || !matchId || !cameraReady || !localStreamRef.current) return;
    const raw = sessionStorage.getItem(`repduel_match_${matchId}`);
    if (!raw) return;
    const info = JSON.parse(raw) as MatchFoundPayload;
    if (info.initiatorId !== user.id || pcRef.current) return;

    const socket = getSocket();
    const pc = createDuelPeerConnection({
      matchId,
      targetUserId: info.opponent.id,
      socket,
      localStream: localStreamRef.current,
      onRemoteStream: (stream) => {
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = stream;
        }
      },
      onConnectionStateChange: setRtcState,
    });
    pcRef.current = pc;

    pc.createOffer()
      .then(async (offer) => {
        await pc.setLocalDescription(offer);
        socket.emit("webrtc:signal", {
          matchId,
          targetUserId: info.opponent.id,
          type: "offer",
          sdp: offer,
        });
      })
      .catch(() => {});
  }, [user, matchId, cameraReady]);

  const handleReady = () => {
    if (!cameraReady) return;
    setHasSignaledReady(true);
    detectorRef.current.reset();
    getSocket().emit("match:ready", { matchId, cameraReady: true });
  };

  const handleForfeit = () => {
    getSocket().emit("match:forfeit", { matchId });
    router.push("/dashboard");
  };

  if (loading || !user) {
    return <div className="p-12 text-center text-sm text-[#D5CEC2]">Entering Duel Arena...</div>;
  }

  const me = snapshot?.participants.find((p) => p.userId === user.id);
  const opponent = snapshot?.participants.find((p) => p.userId !== user.id);
  const myReps = me?.reps ?? 0;
  const oppReps = opponent?.reps ?? 0;
  const maxRef = Math.max(20, myReps, oppReps);

  const mm = String(Math.floor(timeRemaining / 60)).padStart(2, "0");
  const ss = String(timeRemaining % 60).padStart(2, "0");

  return (
    <main className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#171412] p-4">
      {/* Gallery Corner Reticles */}
      <div className="pointer-events-none absolute left-3 top-3 z-20 h-7 w-7 rounded-tl-sm border-l-2 border-t-2 border-[#D9350B]" />
      <div className="pointer-events-none absolute right-3 top-3 z-20 h-7 w-7 rounded-tr-sm border-r-2 border-t-2 border-[#D9350B]" />

      {/* Top Frosted Glass Telemetry Bar */}
      <header className="relative z-10 flex items-center justify-between gap-2 pb-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#F2EDE4]/20 bg-[#171412]/80 px-3 py-1.5 backdrop-blur-xl">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#D9350B] animate-live" />
          <span className="font-mono-num text-[11px] uppercase text-[#F2EDE4]">
            {cameraReady ? "POSE LOCKED" : "CAMERA..."}
          </span>
        </div>

        <span className="rounded-full border border-[#F2EDE4]/20 bg-[#171412]/80 px-3 py-1.5 font-mono-num text-[11px] uppercase text-[#F2EDE4] backdrop-blur-xl">
          {snapshot?.status === "COUNTDOWN"
            ? `START IN ${countdown}S`
            : snapshot?.status === "ACTIVE"
            ? "ONLINE 1V1"
            : "PRE-DUEL"}
        </span>

        <div className="flex items-center gap-2">
          <span className="rounded-full border border-[#F2EDE4]/20 bg-[#171412]/80 px-3 py-1.5 font-mono-num text-xs uppercase text-[#F2EDE4] backdrop-blur-xl tabular-nums">
            {mm}:{ss} LEFT
          </span>
          <button
            type="button"
            onClick={handleForfeit}
            aria-label="Exit duel"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#F2EDE4]/20 bg-[#171412]/80 text-[#F2EDE4]"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Split-Screen Video Viewfinders */}
      <div className="relative z-10 grid flex-1 grid-cols-1 gap-3 lg:grid-cols-2">
        {/* Local Player */}
        <div className="relative overflow-hidden rounded-2xl border border-[#3A342F] bg-black">
          <video
            ref={localVideoRef}
            muted
            playsInline
            className="h-full w-full -scale-x-100 object-cover"
          />
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute inset-0 h-full w-full -scale-x-100"
          />

          <div className="absolute left-3 top-3 rounded-full bg-[#171412]/80 px-3 py-1 font-mono-num text-[11px] text-[#F2EDE4] backdrop-blur-md">
            {getFlagEmoji(user.profile.country)} {user.profile.username} (YOU)
          </div>

          <div className="absolute right-3 top-3 rounded-2xl border border-[#F2EDE4]/20 bg-[#171412]/80 px-4 py-2 text-center backdrop-blur-md">
            <div className="font-display text-4xl font-bold text-[#D9350B] tabular-nums">
              {myReps}
            </div>
            <div className="font-mono-num text-[10px] uppercase text-[#D5CEC2]">REPS</div>
          </div>

          {cameraError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#171412]/90 p-6 text-center">
              <AlertTriangle className="mb-2 h-7 w-7 text-[#D9350B]" />
              <p className="text-sm text-[#F2EDE4]">{cameraError}</p>
            </div>
          )}

          {framingIssue && !cameraError && (
            <div className="absolute bottom-3 left-3 right-3 rounded-full bg-[#171412]/85 px-4 py-1.5 text-center font-mono-num text-[11px] text-amber-300">
              {framingIssue}
            </div>
          )}

          {repWarning && (
            <div className="absolute bottom-12 left-3 right-3 rounded-full bg-[#D9350B]/90 px-4 py-1.5 text-center font-mono-num text-[11px] text-white">
              {repWarning}
            </div>
          )}
        </div>

        {/* Opponent Player */}
        <div className="relative overflow-hidden rounded-2xl border border-[#3A342F] bg-black">
          <video ref={remoteVideoRef} autoPlay playsInline className="h-full w-full object-cover" />

          <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-[#171412]/80 px-3 py-1 font-mono-num text-[11px] text-[#F2EDE4] backdrop-blur-md">
            {opponent?.connected ? (
              <Wifi className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 text-[#D9350B]" />
            )}
            {getFlagEmoji(opponent?.country ?? "US")} {opponent?.username ?? "OPPONENT"}
          </div>

          <div className="absolute right-3 top-3 rounded-2xl border border-[#F2EDE4]/20 bg-[#171412]/80 px-4 py-2 text-center backdrop-blur-md">
            <div className="font-display text-4xl font-bold text-[#F2EDE4] tabular-nums">
              {oppReps}
            </div>
            <div className="font-mono-num text-[10px] uppercase text-[#D5CEC2]">REPS</div>
          </div>

          {rtcState !== "connected" && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#171412]/65">
              <span className="font-mono-num text-xs uppercase text-[#D5CEC2]">
                WebRTC: {rtcState}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Frosted Glass Dual Progress Card */}
      <footer className="relative z-10 mt-3 flex flex-col gap-3 rounded-2xl border border-[#F2EDE4]/20 bg-[#231F1C]/85 p-4 backdrop-blur-xl">
        <div className="space-y-1">
          <div className="flex justify-between font-mono-num text-[11px] uppercase text-[#F2EDE4]">
            <span>YOU: {myReps} REPS</span>
            <span>
              {poseState} · {Math.round(aiConfidence * 100)}% FORM
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full border border-[#3A342F] bg-[#171412]">
            <div
              className="h-full rounded-full bg-[#D9350B] transition-all"
              style={{ width: `${Math.min(100, Math.round((myReps / maxRef) * 100))}%` }}
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between font-mono-num text-[11px] uppercase text-[#D5CEC2]">
            <span>
              @{opponent?.username ?? "OPPONENT"}: {oppReps} REPS
            </span>
            <span>{opponent?.poseState ?? "WAITING"}</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full border border-[#3A342F] bg-[#171412]">
            <div
              className="h-full rounded-full bg-[#F2EDE4] transition-all"
              style={{ width: `${Math.min(100, Math.round((oppReps / maxRef) * 100))}%` }}
            />
          </div>
        </div>

        {snapshot?.status === "WAITING" && (
          <button
            type="button"
            onClick={handleReady}
            disabled={!cameraReady || hasSignaledReady}
            className="btn-vermilion flex w-full items-center justify-center gap-2 py-3 text-xs uppercase tracking-wider disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            {hasSignaledReady ? "Waiting for Opponent..." : "I Am Ready · Start Countdown"}
          </button>
        )}
      </footer>
    </main>
  );
}

export default function DuelArenaPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-[#D5CEC2]">Loading Duel Arena...</div>}>
      <DuelArenaInner />
    </Suspense>
  );
}

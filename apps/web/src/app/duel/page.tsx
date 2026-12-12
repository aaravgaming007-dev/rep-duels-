"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Activity, AlertTriangle, Camera, CheckCircle2, LogOut, Wifi, WifiOff } from "lucide-react";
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
  const detectorRef = useRef<PushUpDetector>(new PushUpDetector());
  const rafRef = useRef<number | null>(null);

  const [snapshot, setSnapshot] = useState<MatchStateSnapshot | null>(null);
  const [countdown, setCountdown] = useState<number>(5);
  const [timeRemaining, setTimeRemaining] = useState<number>(60);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [aiStatus, setAiStatus] = useState<string>("Initializing MediaPipe...");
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
        setAiStatus("AI Pose Tracking Active");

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
              const now = performance.now();
              const result = landmarker.detectForVideo(video, now);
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
        setAiStatus("Pose Detection Offline");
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

    const onCountdown = (data: { secondsRemaining: number }) => {
      setCountdown(data.secondsRemaining);
    };

    const onTick = (data: { secondsRemaining: number }) => {
      setTimeRemaining(data.secondsRemaining);
    };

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
    return <div className="p-12 text-center text-sm text-[#5f5a52]">Entering Duel Arena...</div>;
  }

  const me = snapshot?.participants.find((p) => p.userId === user.id);
  const opponent = snapshot?.participants.find((p) => p.userId !== user.id);

  return (
    <div className="flex min-h-screen flex-col bg-[#12100d] text-[#f5f0e8]">
      {/* Center Match HUD Header */}
      <div className="border-b border-white/10 bg-[#1a1815] px-4 py-3">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-2 font-mono-num text-xs font-bold uppercase tracking-widest text-[#ff4d1c]">
            <span className="h-2 w-2 rounded-full bg-[#ff4d1c] animate-pulse" />
            PUSH-UP DUEL
          </div>

          <div className="flex items-center gap-4">
            <span className="font-mono-num text-xs font-bold uppercase tracking-widest text-[#8a847a]">
              {snapshot?.status === "COUNTDOWN"
                ? `STARTING IN ${countdown}s`
                : snapshot?.status === "ACTIVE"
                ? "LIVE MATCH"
                : "PRE-DUEL CHECK"}
            </span>
            <div className="font-mono-num rounded-[2px] border border-[#ff4d1c] bg-[#ff4d1c]/15 px-3.5 py-1 text-xl font-bold text-[#f5f0e8]">
              {String(Math.floor(timeRemaining / 60)).padStart(2, "0")}:
              {String(timeRemaining % 60).padStart(2, "0")}
            </div>
          </div>

          <button
            onClick={handleForfeit}
            className="inline-flex items-center gap-1.5 rounded-[2px] border border-white/15 px-3 py-1.5 text-xs font-bold text-[#f5f0e8] hover:border-[#ff4d1c] hover:text-[#ff4d1c]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Exit
          </button>
        </div>
      </div>

      {/* Main Split-Screen Arena (Desktop) / Compact Vertical (Mobile) */}
      <div className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-4 p-4 lg:grid-cols-2">
        {/* LEFT: Current User */}
        <div className="panel-ink relative flex flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div className="flex items-center gap-2">
              <span>{getFlagEmoji(user.profile.country)}</span>
              <span className="font-bold text-[#f5f0e8]">{user.profile.username} (YOU)</span>
            </div>
            <div className="font-mono-num text-3xl font-bold text-[#ff4d1c]">
              {me?.reps ?? 0} <span className="text-xs font-normal text-[#8a847a]">REPS</span>
            </div>
          </div>

          <div className="relative aspect-video w-full flex-1 bg-black">
            <video
              ref={localVideoRef}
              muted
              playsInline
              className="h-full w-full object-cover -scale-x-100"
            />
            <canvas
              ref={canvasRef}
              className="pointer-events-none absolute inset-0 h-full w-full -scale-x-100"
            />

            {cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/85 p-6 text-center">
                <AlertTriangle className="mb-2 h-8 w-8 text-[#ff4d1c]" />
                <p className="text-sm font-semibold text-[#f5f0e8]">{cameraError}</p>
              </div>
            )}

            {framingIssue && !cameraError && (
              <div className="absolute bottom-3 left-3 right-3 rounded-[2px] border border-amber-500/40 bg-black/80 px-3 py-2 text-xs text-amber-300">
                {framingIssue}
              </div>
            )}

            {repWarning && (
              <div className="absolute top-3 left-3 right-3 rounded-[2px] border border-[#ff4d1c] bg-black/85 px-3 py-2 text-xs text-[#ff4d1c]">
                Rep rejected: {repWarning}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-white/10 px-4 py-2.5 font-mono-num text-xs text-[#8a847a]">
            <span>STATE: {poseState}</span>
            <span>AI CONFIDENCE: {Math.round(aiConfidence * 100)}%</span>
          </div>
        </div>

        {/* RIGHT: Opponent */}
        <div className="panel-ink relative flex flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div className="flex items-center gap-2">
              <span>{getFlagEmoji(opponent?.country ?? "US")}</span>
              <span className="font-bold text-[#f5f0e8]">
                {opponent?.username ?? "Waiting for Opponent..."}
              </span>
            </div>
            <div className="font-mono-num text-3xl font-bold text-[#f5f0e8]">
              {opponent?.reps ?? 0} <span className="text-xs font-normal text-[#8a847a]">REPS</span>
            </div>
          </div>

          <div className="relative aspect-video w-full flex-1 bg-black">
            <video ref={remoteVideoRef} autoPlay playsInline className="h-full w-full object-cover" />
            {rtcState !== "connected" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 text-center">
                <p className="font-mono-num text-xs uppercase tracking-widest text-[#8a847a]">
                  WebRTC Video: {rtcState}
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-white/10 px-4 py-2.5 font-mono-num text-xs text-[#8a847a]">
            <span className="flex items-center gap-1.5">
              {opponent?.connected ? (
                <Wifi className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 text-[#ff4d1c]" />
              )}
              {opponent?.connected ? "Opponent Connected" : "Opponent Disconnected"}
            </span>
            <span>STATE: {opponent?.poseState ?? "WAITING"}</span>
          </div>
        </div>
      </div>

      {/* Bottom Control & Status Bar */}
      <div className="border-t border-white/10 bg-[#1a1815] px-4 py-3">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 font-mono-num text-xs text-[#8a847a]">
            <span className="flex items-center gap-1.5">
              <Camera className={`h-4 w-4 ${cameraReady ? "text-emerald-400" : "text-[#ff4d1c]"}`} />
              {cameraReady ? "Camera Ready" : "Camera Pending"}
            </span>
            <span className="flex items-center gap-1.5">
              <Activity className="h-4 w-4 text-[#ff4d1c]" />
              {aiStatus}
            </span>
            <span>WebRTC: {rtcState}</span>
          </div>

          {snapshot?.status === "WAITING" && (
            <button
              onClick={handleReady}
              disabled={!cameraReady || hasSignaledReady}
              className="btn-repduel inline-flex items-center gap-2 px-6 py-2.5 text-sm uppercase tracking-wider disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {hasSignaledReady ? "Waiting for Opponent..." : "I Am Ready"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function DuelArenaPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-[#5f5a52]">Loading Duel Arena...</div>}>
      <DuelArenaInner />
    </Suspense>
  );
}

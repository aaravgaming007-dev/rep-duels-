import { RepDuelSocket } from "@/lib/socket/client";

export function getIceServers(): RTCIceServer[] {
  const stunEnv =
    process.env.NEXT_PUBLIC_STUN_URLS ??
    "stun:stun.l.google.com:19302,stun:stun1.l.google.com:19302";

  const servers: RTCIceServer[] = stunEnv
    .split(",")
    .map((u) => u.trim())
    .filter(Boolean)
    .map((urls) => ({ urls }));

  const turnUrl = process.env.NEXT_PUBLIC_TURN_URL;
  if (turnUrl) {
    servers.push({
      urls: turnUrl,
      username: process.env.NEXT_PUBLIC_TURN_USERNAME || undefined,
      credential: process.env.NEXT_PUBLIC_TURN_CREDENTIAL || undefined,
    });
  }

  return servers;
}

export function createDuelPeerConnection(options: {
  matchId: string;
  targetUserId: string;
  socket: RepDuelSocket;
  localStream: MediaStream;
  onRemoteStream: (stream: MediaStream) => void;
  onConnectionStateChange: (state: RTCPeerConnectionState) => void;
}): RTCPeerConnection {
  const pc = new RTCPeerConnection({ iceServers: getIceServers() });

  options.localStream.getTracks().forEach((track) => {
    pc.addTrack(track, options.localStream);
  });

  pc.ontrack = (event) => {
    const [remoteStream] = event.streams;
    if (remoteStream) {
      options.onRemoteStream(remoteStream);
    }
  };

  pc.onicecandidate = (event) => {
    if (event.candidate) {
      options.socket.emit("webrtc:signal", {
        matchId: options.matchId,
        targetUserId: options.targetUserId,
        type: "ice-candidate",
        candidate: event.candidate.toJSON(),
      });
    }
  };

  pc.onconnectionstatechange = () => {
    options.onConnectionStateChange(pc.connectionState);
  };

  return pc;
}

"use client";

import { useEffect, useRef, useState, useCallback, useMemo, memo } from "react";
import {
  Room,
  RoomEvent,
  LocalVideoTrack,
  RemoteVideoTrack,
  LocalAudioTrack,
  RemoteAudioTrack,
  VideoCaptureOptions,
} from "livekit-client";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  Settings,
  SwitchCamera,
  Monitor,
  MonitorOff,
  Loader2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { AudioSynth } from "@/lib/audio-synth";

interface CallConferenceProps {
  roomName: string;
  token: string;
  identity: string; // "User" | "Admin"
  onDisconnect: () => void;
  isFullScreen?: boolean;
}

/* ─── Helpers ─── */
const isMobileDevice = () =>
  typeof window !== "undefined" && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

const formatDuration = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
};

/* ─── Memoised Video Renderer ─── */
const VideoRenderer = memo(({ track }: { track: LocalVideoTrack | RemoteVideoTrack }) => {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    track.attach(el);
    return () => {
      track.detach(el);
    };
  }, [track]);

  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted
      className="w-full h-full object-cover"
      style={{ transform: "scale(1.001)", willChange: "transform", imageRendering: "auto" }}
    />
  );
});
VideoRenderer.displayName = "VideoRenderer";

/* ─── Memoised Audio Renderer ─── */
const AudioRenderer = memo(
  ({ track, sinkId }: { track: RemoteAudioTrack | LocalAudioTrack; sinkId?: string }) => {
    const ref = useRef<HTMLAudioElement>(null);
    useEffect(() => {
      const el = ref.current;
      if (!el) return;
      track.attach(el);
      return () => {
        track.detach(el);
      };
    }, [track]);

    useEffect(() => {
      const el = ref.current;
      if (!el || !sinkId) return;
      if (typeof (el as any).setSinkId === "function") {
        (el as any).setSinkId(sinkId).catch(() => {});
      }
    }, [sinkId]);

    return <audio ref={ref} autoPlay playsInline className="sr-only" />;
  }
);
AudioRenderer.displayName = "AudioRenderer";

/* ─── Main Component ─── */
export function CallConference({
  roomName,
  token,
  identity,
  onDisconnect,
}: CallConferenceProps) {
  const [connecting, setConnecting] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reconnecting, setReconnecting] = useState(false);

  /* Track states — individual slots prevent unnecessary re-renders */
  const [localVideo, setLocalVideo] = useState<LocalVideoTrack | null>(null);
  const [remoteVideo, setRemoteVideo] = useState<RemoteVideoTrack | null>(null);
  const [remoteAudio, setRemoteAudio] = useState<RemoteAudioTrack | null>(null);

  const [hasRemote, setHasRemote] = useState(false);
  const [remoteName, setRemoteName] = useState<string>("Participant");

  /* Toggles */
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [screenShareEnabled, setScreenShareEnabled] = useState(false);
  const [speakerEnabled, setSpeakerEnabled] = useState(true);

  /* Settings */
  const [showSettings, setShowSettings] = useState(false);
  const [devices, setDevices] = useState<{
    cameras: MediaDeviceInfo[];
    mics: MediaDeviceInfo[];
    speakers: MediaDeviceInfo[];
  }>({ cameras: [], mics: [], speakers: [] });
  const [selectedCam, setSelectedCam] = useState("");
  const [selectedMic, setSelectedMic] = useState("");
  const [selectedSpeaker, setSelectedSpeaker] = useState("");

  /* UI */
  const [callDuration, setCallDuration] = useState(0);
  const [isSwapped, setIsSwapped] = useState(false);
  const [localSpeaking, setLocalSpeaking] = useState(false);
  const [remoteSpeaking, setRemoteSpeaking] = useState(false);
  const [audioPlaybackAllowed, setAudioPlaybackAllowed] = useState(true);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");

  /* Refs */
  const roomRef = useRef<Room | null>(null);
  const timerRef = useRef<any>(null);
  const pipRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hangupRef = useRef(false);
  const pipPos = useRef({ x: 0, y: 0 });
  const [pipTranslate, setPipTranslate] = useState({ x: 0, y: 0 });
  const isDragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const dragDist = useRef(0);

  const isMobile = useMemo(() => isMobileDevice(), []);

  /* ─── Load devices ─── */
  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      } catch {
        try {
          await navigator.mediaDevices.getUserMedia({ audio: true });
        } catch {
          try {
            await navigator.mediaDevices.getUserMedia({ video: true });
          } catch {
            /* no perms */
          }
        }
      }
      const list = await navigator.mediaDevices.enumerateDevices();
      if (!mounted) return;
      const cameras = list.filter((d) => d.kind === "videoinput");
      const mics = list.filter((d) => d.kind === "audioinput");
      const speakers = list.filter((d) => d.kind === "audiooutput");
      setDevices({ cameras, mics, speakers });
      if (cameras[0]) setSelectedCam((p) => p || cameras[0].deviceId);
      if (mics[0]) setSelectedMic((p) => p || mics[0].deviceId);
      if (speakers[0]) setSelectedSpeaker((p) => p || speakers[0].deviceId);
    }
    load();
    const onChange = () => load();
    navigator.mediaDevices.addEventListener("devicechange", onChange);
    return () => {
      mounted = false;
      navigator.mediaDevices.removeEventListener("devicechange", onChange);
    };
  }, []);

  /* ─── Connect Room ─── */
  useEffect(() => {
    if (!token) return;

    const livekitUrl =
      process.env.NEXT_PUBLIC_LIVEKIT_URL || "wss://square-ui-chat-livekit.example.com";
    const wsUrl = livekitUrl.startsWith("http") ? livekitUrl.replace(/^http/, "ws") : livekitUrl;

    const mobile = isMobileDevice();

    const r = new Room({
      // High quality adaptive streaming — receiver picks the best layer for its tile size
      adaptiveStream: true,
      // Publisher stops sending layers that no one is subscribed to (saves uplink)
      dynacast: true,
      publishDefaults: {
        // Simulcast: publish multiple quality layers so receivers always get smooth video
        simulcast: true,
        // VP9 offers better visual quality per bitrate than H264 — exactly what Discord uses
        videoCodec: "vp9",
        // Aggressive bitrates for crisp video
        videoEncoding: {
          maxBitrate: mobile ? 3_500_000 : 6_500_000,
          maxFramerate: 30,
        },
        screenShareEncoding: {
          maxBitrate: 8_000_000,
          maxFramerate: 30,
        },
        dtx: true,
        red: true,
        stopMicTrackOnMute: false,
      },
      videoCaptureDefaults: {
        // Discord style: high resolution capture for both mobile and desktop
        resolution: mobile
          ? { width: 1080, height: 1920, frameRate: 30 }
          : { width: 1920, height: 1080, frameRate: 30 },
        facingMode: "user",
      } as VideoCaptureOptions,
      audioCaptureDefaults: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        voiceIsolation: true, // modern browsers only — cleaner voice
      },
      // Network resilience
      reconnectPolicy: {
        nextRetryDelayInMs: ({ retryCount }) => {
          if (retryCount > 6) return null;
          return Math.min(400 * Math.pow(2, retryCount), 6000);
        },
      },
      disconnectOnPageLeave: true,
    });

    roomRef.current = r;
    setConnecting(true);
    setError(null);

    /* ─── Track state helpers (update only what changed) ─── */
    const refreshLocalVideo = () => {
      let track: LocalVideoTrack | null = null;
      r.localParticipant.videoTrackPublications.forEach((pub) => {
        if (pub.track && !pub.track.isMuted) track = pub.track as LocalVideoTrack;
      });
      setLocalVideo((prev) => (prev === track ? prev : track));
    };

    const refreshRemote = () => {
      let remVideo: RemoteVideoTrack | null = null;
      let remAudio: RemoteAudioTrack | null = null;
      let remId: string | null = null;

      r.remoteParticipants.forEach((p) => {
        if (!remId) remId = p.identity;
        p.videoTrackPublications.forEach((pub) => {
          if (pub.track && !pub.track.isMuted) remVideo = pub.track as RemoteVideoTrack;
        });
        p.audioTrackPublications.forEach((pub) => {
          if (pub.track && !pub.track.isMuted) remAudio = pub.track as RemoteAudioTrack;
        });
      });

      setRemoteVideo((prev) => (prev === remVideo ? prev : remVideo));
      setRemoteAudio((prev) => (prev === remAudio ? prev : remAudio));
      setHasRemote(r.remoteParticipants.size > 0);
      if (remId) setRemoteName(remId);
    };

    const refreshAll = () => {
      refreshLocalVideo();
      refreshRemote();
    };

    /* ─── Events ─── */
    r.on(RoomEvent.TrackSubscribed, refreshAll);
    r.on(RoomEvent.TrackUnsubscribed, refreshAll);
    r.on(RoomEvent.TrackPublished, refreshAll);
    r.on(RoomEvent.TrackUnpublished, refreshAll);
    r.on(RoomEvent.LocalTrackPublished, refreshAll);
    r.on(RoomEvent.LocalTrackUnpublished, refreshAll);
    r.on(RoomEvent.TrackMuted, refreshAll);
    r.on(RoomEvent.TrackUnmuted, refreshAll);

    r.on(RoomEvent.ParticipantConnected, () => {
      AudioSynth.playJoin();
      refreshRemote();
    });
    r.on(RoomEvent.ParticipantDisconnected, () => {
      AudioSynth.playLeave();
      refreshRemote();
      // Auto-hangup if remote leaves
      setTimeout(() => {
        if (r.remoteParticipants.size === 0 && !hangupRef.current) {
          hangupRef.current = true;
          r.disconnect();
          onDisconnect();
        }
      }, 5000);
    });

    r.on(RoomEvent.ActiveSpeakersChanged, (speakers) => {
      const ids = new Set(speakers.map((s) => s.identity));
      setLocalSpeaking(ids.has(identity));
      const rem = Array.from(r.remoteParticipants.values())[0];
      setRemoteSpeaking(rem ? ids.has(rem.identity) : false);
    });

    r.on(RoomEvent.AudioPlaybackStatusChanged, () => {
      setAudioPlaybackAllowed(r.canPlaybackAudio);
    });

    r.on(RoomEvent.Reconnecting, () => setReconnecting(true));
    r.on(RoomEvent.Reconnected, () => {
      setReconnecting(false);
      refreshAll();
    });
    r.on(RoomEvent.Disconnected, () => {
      setReconnecting(false);
      if (hangupRef.current) onDisconnect();
    });

    /* ─── Connect & publish ─── */
    (async () => {
      try {
        await r.connect(wsUrl, token, { autoSubscribe: true });
        await r.startAudio().catch(() => {}); // Best-effort autoplay unlock

        // Publish mic
        await r.localParticipant.setMicrophoneEnabled(true, {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          voiceIsolation: true,
        });
        setMicEnabled(true);

        // Publish camera with Discord-level quality
    await r.localParticipant.setCameraEnabled(true, {
      resolution: mobile
        ? { width: 1080, height: 1920, frameRate: 30 }
        : { width: 1920, height: 1080, frameRate: 30 },
      facingMode: "user",
    });
        setCamEnabled(true);

        refreshAll();
        setConnecting(false);

        // Duration timer
        timerRef.current = setInterval(() => {
          setCallDuration((d) => d + 1);
        }, 1000);
      } catch (err: any) {
        console.error("LiveKit connect error:", err);
        setError(err.message || "Connection failed");
        setConnecting(false);
      }
    })();

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      r.disconnect();
    };
  }, [token, roomName, identity, onDisconnect]);

  /* ─── Autoplay unlock gesture listener ─── */
  useEffect(() => {
    const r = roomRef.current;
    if (!r) return;
    const unlock = () => {
      if (!r.canPlaybackAudio) {
        r.startAudio().then(() => setAudioPlaybackAllowed(true)).catch(() => {});
      }
    };
    window.addEventListener("click", unlock);
    window.addEventListener("touchstart", unlock);
    return () => {
      window.removeEventListener("click", unlock);
      window.removeEventListener("touchstart", unlock);
    };
  }, [roomRef.current]);

  /* ─── Draggable PiP ─── */
  const startDrag = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    const cx = "touches" in e ? e.touches[0].clientX : e.clientX;
    const cy = "touches" in e ? e.touches[0].clientY : e.clientY;
    dragStart.current = { x: cx - pipPos.current.x, y: cy - pipPos.current.y };
    dragDist.current = 0;
    isDragging.current = true;
  }, []);

  useEffect(() => {
    if (!isDragging.current) return;
    const move = (e: MouseEvent | TouchEvent) => {
      const cx = "touches" in e ? e.touches[0].clientX : e.clientX;
      const cy = "touches" in e ? e.touches[0].clientY : e.clientY;
      let nx = cx - dragStart.current.x;
      let ny = cy - dragStart.current.y;

      const c = containerRef.current;
      const p = pipRef.current;
      if (c && p) {
        const cr = c.getBoundingClientRect();
        const pr = p.getBoundingClientRect();
        const left = -(cr.width - pr.width - 12);
        const right = 12;
        const top = -(cr.height - pr.height - 80);
        const bottom = 12;
        nx = Math.max(left, Math.min(right, nx));
        ny = Math.max(top, Math.min(bottom, ny));
      }
      const dx = nx - pipPos.current.x;
      const dy = ny - pipPos.current.y;
      dragDist.current += Math.sqrt(dx * dx + dy * dy);
      pipPos.current = { x: nx, y: ny };
      setPipTranslate({ x: nx, y: ny });
    };
    const end = () => {
      isDragging.current = false;
    };
    window.addEventListener("mousemove", move, { passive: true });
    window.addEventListener("touchmove", move, { passive: true });
    window.addEventListener("mouseup", end);
    window.addEventListener("touchend", end);
    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("mouseup", end);
      window.removeEventListener("touchend", end);
    };
  }, []);

  const onPipClick = useCallback(() => {
    if (dragDist.current > 10) return;
    setIsSwapped((s) => !s);
    pipPos.current = { x: 0, y: 0 };
    setPipTranslate({ x: 0, y: 0 });
  }, []);

  /* ─── Controls ─── */
  const toggleMic = useCallback(async () => {
    const r = roomRef.current;
    if (!r) return;
    const next = !micEnabled;
    await r.localParticipant.setMicrophoneEnabled(next);
    setMicEnabled(next);
  }, [micEnabled]);

  const toggleCam = useCallback(async () => {
    const r = roomRef.current;
    if (!r) return;
    const next = !camEnabled;
    await r.localParticipant.setCameraEnabled(next, {
      resolution: isMobile
        ? { width: 1080, height: 1920, frameRate: 30 }
        : { width: 1920, height: 1080, frameRate: 30 },
      facingMode,
    });
    setCamEnabled(next);
    // sync local video state after short delay
    setTimeout(() => {
      let track: LocalVideoTrack | null = null;
      r.localParticipant.videoTrackPublications.forEach((pub) => {
        if (pub.track && !pub.track.isMuted) track = pub.track as LocalVideoTrack;
      });
      setLocalVideo(track);
    }, 300);
  }, [camEnabled, facingMode, isMobile]);

  const toggleScreen = useCallback(async () => {
    const r = roomRef.current;
    if (!r) return;
    const next = !screenShareEnabled;
    try {
      await r.localParticipant.setScreenShareEnabled(next);
      setScreenShareEnabled(next);
    } catch {
      if (next) setScreenShareEnabled(false);
    }
  }, [screenShareEnabled]);

  const handleHangup = useCallback(() => {
    if (hangupRef.current) return;
    hangupRef.current = true;
    if (timerRef.current) clearInterval(timerRef.current);
    AudioSynth.playCallEnd();
    roomRef.current?.disconnect();
    onDisconnect();
  }, [onDisconnect]);

  const flipCamera = useCallback(async () => {
    const r = roomRef.current;
    if (!r || !camEnabled) return;
    const next: "user" | "environment" = facingMode === "user" ? "environment" : "user";
    await r.localParticipant.setCameraEnabled(false);
    await r.localParticipant.setCameraEnabled(true, {
      resolution: { width: 1080, height: 1920, frameRate: 30 },
      facingMode: next,
    });
    setFacingMode(next);
    setTimeout(() => {
      let track: LocalVideoTrack | null = null;
      r.localParticipant.videoTrackPublications.forEach((pub) => {
        if (pub.track && !pub.track.isMuted) track = pub.track as LocalVideoTrack;
      });
      setLocalVideo(track);
    }, 300);
  }, [camEnabled, facingMode]);

  const switchCameraDevice = useCallback(
    async (deviceId: string) => {
      const r = roomRef.current;
      if (!r) return;
      setSelectedCam(deviceId);
      await r.localParticipant.setCameraEnabled(false);
      await r.localParticipant.setCameraEnabled(true, {
        resolution: isMobile
          ? { width: 1080, height: 1920, frameRate: 30 }
          : { width: 1920, height: 1080, frameRate: 30 },
        deviceId: { exact: deviceId },
      });
      setTimeout(() => {
        let track: LocalVideoTrack | null = null;
        r.localParticipant.videoTrackPublications.forEach((pub) => {
          if (pub.track && !pub.track.isMuted) track = pub.track as LocalVideoTrack;
        });
        setLocalVideo(track);
      }, 300);
    },
    [isMobile]
  );

  const switchMicDevice = useCallback(async (deviceId: string) => {
    setSelectedMic(deviceId);
    await roomRef.current?.switchActiveDevice("audioinput", deviceId);
  }, []);

  const switchSpeakerDevice = useCallback(async (deviceId: string) => {
    setSelectedSpeaker(deviceId);
    await roomRef.current?.switchActiveDevice("audiooutput", deviceId);
  }, []);

  /* ─── Derived UI state ─── */
  const mainIsLocal = isSwapped;
  const mainTrack = mainIsLocal ? localVideo : remoteVideo;
  const pipTrack = mainIsLocal ? remoteVideo : localVideo;
  const mainName = mainIsLocal ? `${identity} (You)` : remoteName;
  const pipName = mainIsLocal ? remoteName : "You";
  const mainSpeaking = mainIsLocal ? localSpeaking : remoteSpeaking;
  const pipSpeaking = mainIsLocal ? remoteSpeaking : localSpeaking;

  /* ─── Render ─── */
  if (connecting) {
    return (
      <div className="flex flex-col items-center justify-center h-full w-full bg-[#0f0f0f] text-white">
        <Loader2 className="w-10 h-10 text-emerald-500 animate-spin mb-4" />
        <p className="text-sm font-medium text-slate-200 animate-pulse">Connecting…</p>
        <p className="text-[10px] text-slate-500 mt-1 font-mono">{roomName}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full w-full bg-[#0f0f0f] text-white p-6">
        <VideoOff className="w-10 h-10 text-red-500 mb-3" />
        <p className="text-sm font-semibold text-red-400">Failed to join call</p>
        <p className="text-xs text-slate-400 mt-1 text-center max-w-xs">{error}</p>
        <button
          onClick={handleHangup}
          className="mt-5 px-5 py-2 bg-red-600 hover:bg-red-500 rounded-lg text-xs font-semibold active:scale-95 transition-transform"
        >
          Close
        </button>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col h-full w-full bg-[#0f0f0f] text-white overflow-hidden">
      {/* Remote audio */}
      {remoteAudio && (
        <AudioRenderer track={remoteAudio} sinkId={selectedSpeaker || undefined} />
      )}

      {/* Autoplay hint */}
      {!audioPlaybackAllowed && (
        <button
          onClick={() => roomRef.current?.startAudio().catch(() => {})}
          className="absolute top-14 left-1/2 -translate-x-1/2 z-40 bg-rose-600 text-white text-[11px] font-semibold px-4 py-2 rounded-full shadow-lg active:scale-95 transition-transform"
        >
          Tap to enable audio
        </button>
      )}

      {/* Reconnecting pill */}
      {reconnecting && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-30 bg-amber-500 text-white text-[11px] font-bold px-4 py-1.5 rounded-full shadow animate-pulse">
          Reconnecting…
        </div>
      )}

      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-4 py-3 bg-gradient-to-b from-black/70 to-transparent pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <div className="flex flex-col leading-none">
            <span className="text-[13px] font-bold text-white">GhostChat Call</span>
            <span className="text-[10px] text-slate-400">{roomName}</span>
          </div>
        </div>
        <div className="bg-black/40 px-3 py-1 rounded-full border border-white/10 pointer-events-auto">
          <span className="text-xs font-mono text-slate-200">{formatDuration(callDuration)}</span>
        </div>
      </div>

      {/* Video area */}
      <div ref={containerRef} className="flex-1 relative bg-[#0f0f0f]">
        {!hasRemote ? (
          /* Waiting state */
          <div className="relative w-full h-full flex items-center justify-center">
            {camEnabled && localVideo ? (
              <VideoRenderer track={localVideo} />
            ) : (
              <div className="flex flex-col items-center">
                <div className="w-20 h-20 rounded-full bg-[#1e1f22] flex items-center justify-center text-xl font-bold text-slate-300 mb-3">
                  {identity.charAt(0)}
                </div>
                <p className="text-sm text-slate-400">Camera off</p>
              </div>
            )}
            <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 bg-black/60 px-5 py-3 rounded-xl text-center">
              <p className="text-sm font-medium text-white">Waiting for participant…</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Secure end-to-end encrypted</p>
            </div>
          </div>
        ) : (
          /* Active call */
          <>
            {/* Main feed */}
            <div
              className={`absolute inset-0 flex items-center justify-center bg-[#0f0f0f] transition-all duration-300 ${
                mainSpeaking ? "ring-2 ring-emerald-500/40" : ""
              }`}
            >
              {mainTrack ? (
                <VideoRenderer track={mainTrack} />
              ) : (
                <div className="flex flex-col items-center justify-center w-full h-full">
                  <div
                    className={`w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold mb-3 transition-all ${
                      mainSpeaking ? "bg-emerald-500 text-black scale-110" : "bg-[#1e1f22] text-slate-300"
                    }`}
                  >
                    {mainName.charAt(0).toUpperCase()}
                  </div>
                  <p className="text-sm text-slate-400">Camera off</p>
                </div>
              )}
              {/* Name badge */}
              <div className="absolute bottom-24 left-3 bg-black/60 px-2.5 py-1 rounded-lg text-[11px] text-white font-medium flex items-center gap-1.5 z-10">
                {mainName}
                {mainSpeaking && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />}
              </div>
            </div>

            {/* PiP */}
            <div
              ref={pipRef}
              onMouseDown={startDrag}
              onTouchStart={startDrag}
              onClick={onPipClick}
              style={{
                transform: `translate3d(${pipTranslate.x}px, ${pipTranslate.y}px, 0)`,
                transition: isDragging.current ? "none" : "transform 0.2s ease-out",
                willChange: "transform",
              }}
              className={`absolute z-10 rounded-xl overflow-hidden shadow-2xl border-2 cursor-grab active:cursor-grabbing select-none touch-none ${
                pipSpeaking ? "border-emerald-500 shadow-emerald-500/20" : "border-white/10"
              } ${isMobile ? "w-28 h-44" : "w-56 h-36"}`}
            >
              {pipTrack ? (
                <div className="w-full h-full bg-black">
                  <VideoRenderer track={pipTrack} />
                </div>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-[#1e1f22]">
                  <div className="w-10 h-10 rounded-full bg-[#2b2d31] flex items-center justify-center text-sm font-bold text-slate-300">
                    {pipName.charAt(0)}
                  </div>
                  <span className="text-[9px] text-slate-500 mt-1">Off</span>
                </div>
              )}
              <div className="absolute bottom-1 left-1.5 bg-black/50 px-1 rounded text-[10px] text-white">
                {pipName}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Bottom controls pill */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20">
        <div className="flex items-center gap-2 sm:gap-3 bg-[#1e1f22]/80 border border-white/10 px-4 py-2.5 rounded-full backdrop-blur-sm shadow-2xl">
          {/* Mic */}
          <ControlBtn active={!micEnabled} onClick={toggleMic} danger={!micEnabled} label={micEnabled ? "Mute" : "Unmute"}>
            {micEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </ControlBtn>

          {/* Cam */}
          <ControlBtn active={!camEnabled} onClick={toggleCam} danger={!camEnabled} label={camEnabled ? "Turn off cam" : "Turn on cam"}>
            {camEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
          </ControlBtn>

          {/* Flip camera */}
          {isMobile && (
            <ControlBtn active={false} onClick={flipCamera} disabled={!camEnabled} label="Flip">
              <SwitchCamera className="w-5 h-5" />
            </ControlBtn>
          )}

          {/* Screen share */}
          <ControlBtn active={screenShareEnabled} onClick={toggleScreen} accent={screenShareEnabled} label="Share">
            {screenShareEnabled ? <MonitorOff className="w-5 h-5" /> : <Monitor className="w-5 h-5" />}
          </ControlBtn>

          {/* Speaker toggle */}
          <ControlBtn active={!speakerEnabled} onClick={() => setSpeakerEnabled((s) => !s)} label={speakerEnabled ? "Speaker on" : "Speaker off"}>
            {speakerEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </ControlBtn>

          {/* Settings */}
          <ControlBtn active={showSettings} onClick={() => setShowSettings((s) => !s)} label="Devices">
            <Settings className="w-5 h-5" />
          </ControlBtn>

          {/* Hangup */}
          <button
            onClick={handleHangup}
            className="p-3 rounded-full bg-red-600 hover:bg-red-500 text-white active:scale-90 transition-transform shadow-lg"
            title="End call"
          >
            <PhoneOff className="w-5 h-5 rotate-[135deg]" />
          </button>
        </div>
      </div>

      {/* Settings panel */}
      {showSettings && (
        <div className="absolute inset-0 bg-black/70 z-30 flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#1e1f22] border border-white/10 rounded-2xl p-5 shadow-2xl animate-in slide-in-from-bottom-4">
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <Settings className="w-4 h-4 text-emerald-400" /> Devices
            </h3>
            <div className="space-y-3">
              <DeviceSelect
                label="Camera"
                value={selectedCam}
                options={devices.cameras}
                onChange={switchCameraDevice}
              />
              <DeviceSelect
                label="Microphone"
                value={selectedMic}
                options={devices.mics}
                onChange={switchMicDevice}
              />
              <DeviceSelect
                label="Speaker"
                value={selectedSpeaker}
                options={devices.speakers}
                onChange={switchSpeakerDevice}
              />
            </div>
            <button
              onClick={() => setShowSettings(false)}
              className="mt-5 w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg active:scale-[0.98] transition-transform"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Sub-components ─── */
function ControlBtn({
  children,
  onClick,
  active,
  danger,
  accent,
  disabled,
  label,
}: {
  children: React.ReactNode;
  onClick: () => void;
  active?: boolean;
  danger?: boolean;
  accent?: boolean;
  disabled?: boolean;
  label?: string;
}) {
  let cls = "p-3 rounded-full border transition-colors active:scale-90 ";
  if (danger) {
    cls += "bg-red-600 border-red-500 text-white shadow-md";
  } else if (accent) {
    cls += "bg-emerald-600/20 border-emerald-500/40 text-emerald-400";
  } else if (active) {
    cls += "bg-white/20 border-white/30 text-white";
  } else {
    cls += "bg-white/5 border-white/10 text-white hover:bg-white/15";
  }
  if (disabled) cls += " opacity-40 pointer-events-none";
  return (
    <button onClick={onClick} className={cls} title={label}>
      {children}
    </button>
  );
}

function DeviceSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: MediaDeviceInfo[];
  onChange: (val: string) => void;
}) {
  return (
    <div>
      <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-[#2b2d31] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none appearance-none"
      >
        {options.length === 0 ? (
          <option>Default</option>
        ) : (
          options.map((d) => (
            <option key={d.deviceId} value={d.deviceId}>
              {d.label || `${label} ${d.deviceId.slice(0, 4)}`}
            </option>
          ))
        )}
      </select>
    </div>
  );
}

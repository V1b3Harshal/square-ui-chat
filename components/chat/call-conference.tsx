"use client";

import { useEffect, useRef, useState } from "react";
import { 
  Room, 
  RoomEvent, 
  VideoPresets, 
  VideoPreset,
  Track, 
  RemoteTrack, 
  RemoteVideoTrack, 
  RemoteAudioTrack, 
  LocalVideoTrack, 
  LocalAudioTrack,
  Participant,
  RoomOptions,
  ConnectionState
} from "livekit-client";
import { 
  Mic, 
  MicOff, 
  Video, 
  VideoOff, 
  PhoneOff, 
  Settings, 
  Volume2, 
  VolumeX, 
  Monitor, 
  MonitorOff, 
  Maximize2, 
  Minimize2,
  Check,
  ChevronDown,
  Loader2,
  SwitchCamera
} from "lucide-react";
import { AudioSynth } from "@/lib/audio-synth";

interface CallConferenceProps {
  roomName: string;
  token: string;
  identity: string; // "User" | "Admin"
  onDisconnect: () => void;
  isFullScreen?: boolean;
}

interface TrackInfo {
  sid: string;
  participantIdentity: string;
  track: RemoteVideoTrack | LocalVideoTrack | RemoteAudioTrack | LocalAudioTrack;
  kind: "video" | "audio";
}

export function CallConference({ 
  roomName, 
  token, 
  identity, 
  onDisconnect,
  isFullScreen = false 
}: CallConferenceProps) {
  const [room, setRoom] = useState<Room | null>(null);
  const [connecting, setConnecting] = useState(true);
  const [devicesLoaded, setDevicesLoaded] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Tracks states
  const [videoTracks, setVideoTracks] = useState<TrackInfo[]>([]);
  const [audioTracks, setAudioTracks] = useState<TrackInfo[]>([]);
  const [activeSpeakers, setActiveSpeakers] = useState<string[]>([]);

  // Remote participant tracking (fixes "waiting" when participant connected but no video)
  const [remoteParticipantIds, setRemoteParticipantIds] = useState<string[]>([]);

  // Toggles
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [screenShareEnabled, setScreenShareEnabled] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [speakerEnabled, setSpeakerEnabled] = useState(true);

  // Settings & Devices
  const [showSettings, setShowSettings] = useState(false);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [microphones, setMicrophones] = useState<MediaDeviceInfo[]>([]);
  const [speakers, setSpeakers] = useState<MediaDeviceInfo[]>([]);
  const [selectedCam, setSelectedCam] = useState<string>("");
  const [selectedMic, setSelectedMic] = useState<string>("");
  const [selectedSpeaker, setSelectedSpeaker] = useState<string>("");

  // UI state
  const [callDuration, setCallDuration] = useState(0);
  const durationIntervalRef = useRef<any>(null);
  const disconnectInitiatedRef = useRef(false);
  const autoEndTimeoutRef = useRef<any>(null);

  // Detect mobile for flip camera button
  const isMobile = typeof window !== "undefined" && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

  // Swap video feed (true = local is fullscreen, remote is PiP; false = remote is fullscreen, local is PiP)
  const [isSwapped, setIsSwapped] = useState(false);

  // Audio Playback Autoplay Policy state
  const [audioPlaybackAllowed, setAudioPlaybackAllowed] = useState(true);

  // Fetch devices on mount + listen for device changes (headphones/bluetooth plug/unplug)
  useEffect(() => {
    async function loadDevices() {
      if (typeof window === "undefined" || !navigator?.mediaDevices) {
        console.warn("navigator.mediaDevices is not supported in this environment");
        setPermissionDenied(true);
        setDevicesLoaded(true);
        return;
      }
      try {
        await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      } catch (err) {
        console.warn("Failed to get both audio & video permissions, trying audio-only:", err);
        try {
          await navigator.mediaDevices.getUserMedia({ audio: true });
        } catch (audioErr) {
          console.warn("Failed to get audio permission, trying video-only:", audioErr);
          try {
            await navigator.mediaDevices.getUserMedia({ video: true });
          } catch (videoErr) {
            console.warn("Failed to get any media permissions:", videoErr);
            setPermissionDenied(true);
          }
        }
      }
      await refreshDeviceList();
      setDevicesLoaded(true);
    }

    async function refreshDeviceList() {
      if (typeof window === "undefined" || !navigator?.mediaDevices) return;
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const cams = devices.filter(d => d.kind === "videoinput");
        const mics = devices.filter(d => d.kind === "audioinput");
        const spks = devices.filter(d => d.kind === "audiooutput");

        setCameras(cams);
        setMicrophones(mics);
        setSpeakers(spks);

        if (cams.length > 0) {
          setSelectedCam(prev => prev || cams[0].deviceId);
        }
        if (mics.length > 0) {
          setSelectedMic(prev => prev || mics[0].deviceId);
        }
        if (spks.length > 0) {
          setSelectedSpeaker(prev => prev || spks[0].deviceId);
        }
      } catch (enumErr) {
        console.warn("Failed to enumerate devices:", enumErr);
      }
    }

    loadDevices();

    // Listen for device changes (bluetooth connect/disconnect, headphones plug/unplug)
    const handleDeviceChange = () => refreshDeviceList();
    navigator.mediaDevices?.addEventListener("devicechange", handleDeviceChange);
    return () => {
      navigator.mediaDevices?.removeEventListener("devicechange", handleDeviceChange);
    };
  }, []);

  // Initialize and connect room
  useEffect(() => {
    if (!token || !devicesLoaded) return;

    AudioSynth.playJoin();
    const livekitUrl = process.env.NEXT_PUBLIC_LIVEKIT_URL || "wss://square-ui-chat-livekit.example.com";
    
    // We clean the URL to ensure it is websocket
    const wsUrl = livekitUrl.startsWith("http") 
      ? livekitUrl.replace(/^http/, "ws") 
      : livekitUrl;

    const r = new Room({
      adaptiveStream: {
        pixelDensity: "screen", // Accounts for devicePixelRatio on Retina/High-DPI smart screens so the stream is incredibly sharp
      },
      dynacast: false, // Prevent aggressive downscaling of quality based on layout tile size to preserve ultimate crispness
      // Audio optimization: echo cancellation, noise suppression, auto gain
      audioCaptureDefaults: {
        autoGainControl: true,
        echoCancellation: true,
        noiseSuppression: true,
      },
      // Video capture: Maximize hardware capabilities (Full HD 1080p, ideal 60fps, up to 120fps if supported)
      videoCaptureDefaults: {
        resolution: { width: 1920, height: 1080 },
        frameRate: { ideal: 60, max: 120 },
        facingMode: "user",
      },
      publishDefaults: {
        simulcast: true, // Force the hardware to maintain premium streams simultaneously
        videoSimulcastLayers: [
          VideoPresets.h1080, // Crisp tier: 1920x1080
          VideoPresets.h720,  // Fluid fallback tier: 1280x720
        ],
        videoCodec: "vp9", // Force modern high-performance VP9 codec for ultra-sharp details at high bitrates
        videoEncoding: {
          maxBitrate: 6000000, // 6 Mbps for extremely crisp, Discord-like high-fidelity video streams
          maxFramerate: 60,   // Fixed high-fluidity 60 FPS target
        },
        screenShareEncoding: {
          maxBitrate: 8000000, // Crisp document and UI sharing
          maxFramerate: 60,
        },
        // Prioritize smooth audio over video during bandwidth drops
        dtx: true,        // Discontinuous transmission — saves bandwidth when not speaking
        red: true,        // Redundant encoding — protects audio against packet loss
        stopMicTrackOnMute: false,
      },
      // Reconnect automatically on network hiccups instead of dropping
      reconnectPolicy: {
        nextRetryDelayInMs: (context: { retryCount: number }) => {
          if (context.retryCount > 7) return null; // give up after 7 retries
          // Exponential backoff: 300ms, 600ms, 1200ms, 2400ms...
          return Math.min(300 * Math.pow(2, context.retryCount), 8000);
        },
      },
      disconnectOnPageLeave: true,
    });

    setRoom(r);

    const updateRemoteParticipants = () => {
      const ids: string[] = [];
      r.remoteParticipants.forEach((p) => ids.push(p.identity));
      setRemoteParticipantIds(ids);
    };

    // Track state updaters
    const updateTracks = () => {
      const v: TrackInfo[] = [];
      const a: TrackInfo[] = [];

      // Local tracks
      r.localParticipant.videoTrackPublications.forEach(pub => {
        if (pub.track) {
          v.push({
            sid: pub.trackSid,
            participantIdentity: r.localParticipant.identity,
            track: pub.track as LocalVideoTrack,
            kind: "video"
          });
        }
      });

      r.localParticipant.audioTrackPublications.forEach(pub => {
        if (pub.track) {
          a.push({
            sid: pub.trackSid,
            participantIdentity: r.localParticipant.identity,
            track: pub.track as LocalAudioTrack,
            kind: "audio"
          });
        }
      });

      // Remote tracks
      r.remoteParticipants.forEach((p: Participant) => {
        p.videoTrackPublications.forEach((pub) => {
          if (pub.track) {
            v.push({
              sid: pub.trackSid,
              participantIdentity: p.identity,
              track: pub.track as RemoteVideoTrack,
              kind: "video"
            });
          }
        });

        p.audioTrackPublications.forEach((pub) => {
          if (pub.track) {
            a.push({
              sid: pub.trackSid,
              participantIdentity: p.identity,
              track: pub.track as RemoteAudioTrack,
              kind: "audio"
            });
          }
        });
      });

      setVideoTracks(v);
      setAudioTracks(a);
      updateRemoteParticipants();
    };

    // Events registration
    r.on(RoomEvent.TrackSubscribed, (track, publication, participant) => {
      updateTracks();
    });

    r.on(RoomEvent.TrackUnsubscribed, (track, publication, participant) => {
      updateTracks();
    });

    r.on(RoomEvent.TrackPublished, () => {
      updateTracks();
    });

    r.on(RoomEvent.TrackUnpublished, () => {
      updateTracks();
    });

    r.on(RoomEvent.LocalTrackPublished, () => {
      updateTracks();
    });

    r.on(RoomEvent.LocalTrackUnpublished, () => {
      updateTracks();
    });

    r.on(RoomEvent.ParticipantConnected, () => {
      AudioSynth.playJoin();
      updateTracks();
      // Clear any auto-end timer since someone joined
      if (autoEndTimeoutRef.current) {
        clearTimeout(autoEndTimeoutRef.current);
        autoEndTimeoutRef.current = null;
      }
    });

    r.on(RoomEvent.ParticipantDisconnected, () => {
      AudioSynth.playLeave();
      updateTracks();
      // Auto-end after 5s if no remote participants remain (1-on-1 call ended by other side)
      autoEndTimeoutRef.current = setTimeout(() => {
        if (r.remoteParticipants.size === 0 && !disconnectInitiatedRef.current) {
          disconnectInitiatedRef.current = true;
          r.disconnect();
          onDisconnect();
        }
      }, 5000);
    });

    r.on(RoomEvent.ActiveSpeakersChanged, (speakers) => {
      setActiveSpeakers(speakers.map(s => s.identity));
    });

    r.on(RoomEvent.AudioPlaybackStatusChanged, () => {
      console.log("[LiveKit] Audio playback status changed. Can play:", r.canPlaybackAudio);
      setAudioPlaybackAllowed(r.canPlaybackAudio);
    });

    r.on(RoomEvent.TrackSubscriptionFailed, (trackSid, participant, reason) => {
      console.error(`[LiveKit] Track subscription failed for ${trackSid} of participant ${participant.identity}:`, reason);
    });

    r.on(RoomEvent.TrackMuted, (pub, participant) => {
      console.log(`[LiveKit] Track muted: ${pub.trackSid} for participant ${participant.identity}`);
      updateTracks();
    });

    r.on(RoomEvent.TrackUnmuted, (pub, participant) => {
      console.log(`[LiveKit] Track unmuted: ${pub.trackSid} for participant ${participant.identity}`);
      updateTracks();
    });

    // Network resilience: show reconnecting state instead of dropping
    r.on(RoomEvent.Reconnecting, () => {
      console.log("[LiveKit] Reconnecting...");
      setReconnecting(true);
    });

    r.on(RoomEvent.Reconnected, () => {
      console.log("[LiveKit] Reconnected successfully");
      setReconnecting(false);
      updateTracks();
    });

    r.on(RoomEvent.Disconnected, () => {
      setReconnecting(false);
      // Only fire onDisconnect if the disconnect was user-initiated (hangup button)
      // not from cleanup/re-render
      if (disconnectInitiatedRef.current) {
        onDisconnect();
      }
    });

    async function connectRoom() {
      try {
        setConnecting(true);
        await r.connect(wsUrl, token);
        setConnecting(false);

        // Pick up any participants already in the room (e.g. user joined before admin)
        updateTracks();

        // Publish local mic & camera (gracefully fallback if permission is denied or no devices exist)
        try {
          await r.localParticipant.setMicrophoneEnabled(true);
          setMicEnabled(true);
        } catch (micErr) {
          console.warn("Failed to auto-enable microphone:", micErr);
          setMicEnabled(false);
        }

        try {
          await r.localParticipant.setCameraEnabled(true);
          setCamEnabled(true);
        } catch (camErr) {
          console.warn("Failed to auto-enable camera:", camErr);
          setCamEnabled(false);
        }

        // Update tracks again after publishing local media
        updateTracks();

        // Start call duration timer
        setCallDuration(0);
        durationIntervalRef.current = setInterval(() => {
          setCallDuration(prev => prev + 1);
        }, 1000);

      } catch (err: any) {
        console.error("Failed to connect to LiveKit:", err);
        setError(`Connection failed: ${err.message || err.toString()}`);
        setConnecting(false);
      }
    }

    connectRoom();

    return () => {
      AudioSynth.stopRinging();
      if (durationIntervalRef.current) clearInterval(durationIntervalRef.current);
      if (autoEndTimeoutRef.current) clearTimeout(autoEndTimeoutRef.current);
      r.disconnect();
    };
  }, [token, roomName, devicesLoaded]);

  // Global click/touch listener to unlock browser autoplay restriction for audio
  useEffect(() => {
    if (!room) return;

    const handleUnlockAudio = async () => {
      if (!room.canPlaybackAudio) {
        console.log("[Audio Autoplay] Trying to unlock audio playback via user gesture...");
        try {
          await room.startAudio();
          console.log("[Audio Autoplay] Successfully unlocked audio playback!");
          setAudioPlaybackAllowed(true);
        } catch (err) {
          console.error("[Audio Autoplay] Failed to start audio context:", err);
        }
      }
    };

    window.addEventListener("click", handleUnlockAudio);
    window.addEventListener("touchstart", handleUnlockAudio);

    // Initial check
    setAudioPlaybackAllowed(room.canPlaybackAudio);

    return () => {
      window.removeEventListener("click", handleUnlockAudio);
      window.removeEventListener("touchstart", handleUnlockAudio);
    };
  }, [room]);

  // Handle local track triggers
  const handleToggleMic = async () => {
    if (!room) return;
    const next = !micEnabled;
    try {
      await room.localParticipant.setMicrophoneEnabled(next);
      setMicEnabled(next);
    } catch (err) {
      console.warn("Failed to toggle microphone:", err);
    }
  };

  const handleToggleCam = async () => {
    if (!room) return;
    const next = !camEnabled;
    try {
      await room.localParticipant.setCameraEnabled(next);
      setCamEnabled(next);
    } catch (err) {
      console.warn("Failed to toggle camera:", err);
    }
  };

  const handleToggleScreenShare = async () => {
    if (!room) return;
    try {
      const next = !screenShareEnabled;
      await room.localParticipant.setScreenShareEnabled(next);
      setScreenShareEnabled(next);
    } catch (err) {
      console.warn("Screen share toggled error:", err);
      setScreenShareEnabled(false);
    }
  };

  const handleDisconnect = async () => {
    disconnectInitiatedRef.current = true;
    if (autoEndTimeoutRef.current) clearTimeout(autoEndTimeoutRef.current);
    AudioSynth.playCallEnd();
    if (room) {
      await room.disconnect();
    }
    onDisconnect();
  };

  // Flip camera (mobile: front ↔ back)
  const handleFlipCamera = async () => {
    if (!room) return;
    try {
      // 1. Try native WebRTC switchCamera method first
      if (localVideo?.track) {
        const localTrack = localVideo.track as any;
        if (typeof localTrack.switchCamera === "function") {
          await localTrack.switchCamera();
          return;
        }
      }
      // 2. Fall back to manual device enumeration swapping
      if (cameras.length >= 2) {
        const currentIdx = cameras.findIndex(c => c.deviceId === selectedCam);
        const nextIdx = (currentIdx + 1) % cameras.length;
        const nextDevice = cameras[nextIdx];
        if (nextDevice) {
          setSelectedCam(nextDevice.deviceId);
          await room.switchActiveDevice("videoinput", nextDevice.deviceId);
        }
      }
    } catch (err) {
      console.warn("Failed to switch camera:", err);
    }
  };

  // Device selectors
  const switchCamera = async (deviceId: string) => {
    if (!room) return;
    setSelectedCam(deviceId);
    await room.switchActiveDevice("videoinput", deviceId);
  };

  const switchMic = async (deviceId: string) => {
    if (!room) return;
    setSelectedMic(deviceId);
    await room.switchActiveDevice("audioinput", deviceId);
  };

  const switchSpeaker = async (deviceId: string) => {
    if (!room) return;
    setSelectedSpeaker(deviceId);
    await room.switchActiveDevice("audiooutput", deviceId);
  };

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  // Filter video tracks for drawing
  const localVideo = videoTracks.find(t => t.participantIdentity === identity);
  const remoteVideos = videoTracks.filter(t => t.participantIdentity !== identity);
  const hasRemoteParticipants = remoteParticipantIds.length > 0;

  if (connecting) {
    return (
      <div className="flex flex-col items-center justify-center h-full w-full bg-slate-950/90 text-white rounded-2xl p-8 backdrop-blur-xl">
        <Loader2 className="w-12 h-12 text-emerald-500 animate-spin mb-4" />
        <p className="text-emerald-400 font-medium text-lg animate-pulse">Connecting to call room...</p>
        <p className="text-xs text-slate-500 mt-2">Room: {roomName}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full w-full bg-slate-950/90 text-white rounded-2xl p-8 backdrop-blur-xl border border-red-500/20">
        <VideoOff className="w-12 h-12 text-red-500 mb-4" />
        <p className="text-red-400 font-medium text-lg mb-2">Failed to join call</p>
        <p className="text-sm text-slate-400 max-w-md text-center">{error}</p>
        <button 
          onClick={onDisconnect}
          className="mt-6 px-6 py-2 bg-red-600 hover:bg-red-500 rounded-lg text-sm font-medium transition-all active:scale-95 shadow-lg shadow-red-600/20"
        >
          Close Room
        </button>
      </div>
    );
  }

  return (
    <div className={`relative flex flex-col h-full w-full ${isFullScreen ? "min-h-[480px] md:min-h-[600px]" : ""} bg-slate-950 text-white sm:rounded-2xl rounded-none overflow-hidden shadow-2xl sm:border border-none border-white/10`}>
      {/* ── Render remote audio tracks only (excludes local mic playback to prevent feedback/choppiness) ── */}
      {audioTracks
        .filter(tInfo => tInfo.participantIdentity !== identity)
        .map(tInfo => (
          <AudioTrackRenderer 
            key={tInfo.sid} 
            track={tInfo.track as RemoteAudioTrack} 
            sinkId={selectedSpeaker}
          />
        ))}

      {/* ── Autoplay Audio Warning Overlay ── */}
      {!audioPlaybackAllowed && (
        <div 
          onClick={async (e) => {
            e.stopPropagation();
            if (room) {
              try {
                await room.startAudio();
                setAudioPlaybackAllowed(true);
              } catch (err) {
                console.error("[Audio Autoplay click] Failed to start audio context:", err);
              }
            }
          }}
          className="absolute top-16 left-1/2 -translate-x-1/2 z-40 bg-rose-600/90 hover:bg-rose-500 active:scale-95 transition-all backdrop-blur-md px-4 py-2.5 rounded-2xl flex items-center gap-3 shadow-lg border border-rose-500/20 cursor-pointer max-w-sm pointer-events-auto select-none"
        >
          <div className="w-8 h-8 rounded-full bg-black/20 flex items-center justify-center animate-pulse shrink-0">
            <VolumeX className="w-4 h-4 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-bold text-white leading-tight">Audio Playback Blocked</span>
            <span className="text-[10px] text-rose-100 font-medium leading-none mt-0.5">Tap anywhere on the screen to hear sound!</span>
          </div>
        </div>
      )}

      {/* ── Top Bar Overlay ── */}
      <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between p-4 bg-gradient-to-b from-black/80 to-transparent pointer-events-none">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-white pointer-events-auto">GhostChat SafeRoom</span>
            <span className="text-xs text-slate-400">{roomName}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 pointer-events-auto">
          <span className="text-xs text-slate-300 font-mono">{formatDuration(callDuration)}</span>
        </div>
      </div>

      {/* ── Reconnecting Banner ── */}
      {reconnecting && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-30 bg-amber-500/90 backdrop-blur-md px-4 py-2 rounded-full flex items-center gap-2 shadow-lg animate-pulse">
          <Loader2 className="w-4 h-4 text-white animate-spin" />
          <span className="text-xs font-semibold text-white">Reconnecting...</span>
        </div>
      )}

      {/* ── Grid Container for Video Feeds ── */}
      <div className="flex-1 relative flex items-center justify-center overflow-hidden bg-slate-950">
        {!hasRemoteParticipants ? (
          // ── WAITING for other participant to join ──
          <div className="relative w-full h-full flex items-center justify-center">
            {camEnabled && localVideo ? (
              <VideoTrackRenderer track={localVideo.track as LocalVideoTrack} />
            ) : (
              <div className="flex flex-col items-center justify-center text-center p-6">
                <div className="w-24 h-24 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-4 text-emerald-400 font-semibold text-2xl shadow-inner shadow-emerald-500/5">
                  {identity.charAt(0)}
                </div>
                <p className="text-sm text-slate-300 font-semibold">Your video is off</p>
              </div>
            )}
            {/* Waiting overlay */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-950/80 backdrop-blur-xl border border-white/10 px-6 py-4 rounded-xl shadow-2xl flex flex-col items-center pointer-events-auto max-w-xs text-center">
              <Loader2 className="w-6 h-6 text-emerald-400 animate-spin mb-3" />
              <p className="text-sm text-slate-200 font-medium">Waiting for other participant...</p>
              <p className="text-[11px] text-slate-400 mt-1">They will join your encrypted session shortly.</p>
            </div>
          </div>
        ) : (
          // ── BOTH PARTICIPANTS CONNECTED ──
          <div className="relative w-full h-full">
            {/* Fullscreen Video Feed */}
            {(() => {
              // Determine what goes fullscreen vs what goes in PiP
              const mainIsLocal = isSwapped;
              const remoteId = remoteParticipantIds[0] || "Participant";
              const rVideo = remoteVideos.find(t => t.participantIdentity === remoteId);
              const remoteIsSpeaking = activeSpeakers.includes(remoteId);
              const localIsSpeaking = activeSpeakers.includes(identity);

              return (
                <>
                  {/* MAIN FULLSCREEN VIEW */}
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-950">
                    {mainIsLocal ? (
                      // Local is fullscreen
                      camEnabled && localVideo ? (
                        <VideoTrackRenderer track={localVideo.track as LocalVideoTrack} />
                      ) : (
                        <div className="flex flex-col items-center justify-center relative">
                          {localIsSpeaking && (
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20 animate-pulse">
                              <span className="w-48 h-48 rounded-full bg-emerald-500/10 absolute" />
                            </div>
                          )}
                          <div className={`w-24 h-24 rounded-full flex items-center justify-center mb-3 text-3xl font-bold transition-all duration-300 ${
                            localIsSpeaking ? "bg-emerald-500 text-slate-950 scale-110 shadow-lg shadow-emerald-500/30" : "bg-slate-800 text-slate-300"
                          }`}>
                            {identity.charAt(0)}
                          </div>
                          <span className="text-sm text-slate-400">Your Camera is Off</span>
                        </div>
                      )
                    ) : (
                      // Remote is fullscreen
                      rVideo ? (
                        <VideoTrackRenderer track={rVideo.track as RemoteVideoTrack} />
                      ) : (
                        <div className="flex flex-col items-center justify-center relative">
                          {remoteIsSpeaking && (
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20 animate-pulse">
                              <span className="w-48 h-48 rounded-full bg-emerald-500/10 absolute" />
                            </div>
                          )}
                          <div className={`w-24 h-24 rounded-full flex items-center justify-center mb-3 text-3xl font-bold transition-all duration-300 ${
                            remoteIsSpeaking ? "bg-emerald-500 text-slate-950 scale-110 shadow-lg shadow-emerald-500/30" : "bg-slate-800 text-slate-300"
                          }`}>
                            {remoteId.charAt(0)}
                          </div>
                          <span className="text-sm text-slate-400">{remoteIsSpeaking ? "Speaking..." : "Camera Off"}</span>
                        </div>
                      )
                    )}

                    {/* Main Feed Label Badge */}
                    <div className="absolute bottom-28 left-4 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10 text-[11px] flex items-center gap-2 z-10 select-none">
                      <span className="text-slate-200 font-semibold">
                        {mainIsLocal ? `${identity} (You)` : remoteId}
                      </span>
                      {((mainIsLocal && localIsSpeaking) || (!mainIsLocal && remoteIsSpeaking)) && (
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      )}
                    </div>
                  </div>

                  {/* FLOATING PICTURE-IN-PICTURE (PiP) OVERLAY */}
                  <div 
                    onClick={() => setIsSwapped(!isSwapped)}
                    className={`absolute z-10 rounded-2xl overflow-hidden border shadow-2xl transition-all duration-300 cursor-pointer hover:scale-105 active:scale-95 group ${
                      ((!mainIsLocal && localIsSpeaking) || (mainIsLocal && remoteIsSpeaking)) 
                        ? "border-emerald-500 ring-2 ring-emerald-500/20" 
                        : "border-white/20 hover:border-white/40"
                    } ${isMobile ? "bottom-24 right-3 w-28 h-40" : "bottom-24 right-4 w-48 h-36"}`}
                  >
                    {!mainIsLocal ? (
                      // Local video is in PiP
                      camEnabled && localVideo ? (
                        <VideoTrackRenderer track={localVideo.track as LocalVideoTrack} />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900">
                          <div className="w-10 h-10 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center text-slate-300 font-bold text-sm">
                            {identity.charAt(0)}
                          </div>
                          <span className="text-[9px] text-slate-500 mt-1">Video Off</span>
                        </div>
                      )
                    ) : (
                      // Remote video is in PiP
                      rVideo ? (
                        <VideoTrackRenderer track={rVideo.track as RemoteVideoTrack} />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900">
                          <div className="w-10 h-10 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center text-slate-300 font-bold text-sm">
                            {remoteId.charAt(0)}
                          </div>
                          <span className="text-[9px] text-slate-500 mt-1">Video Off</span>
                        </div>
                      )
                    )}

                    {/* Swap Instruction Overlay (Mobile: tap action; Desktop: hover effect) */}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[10px] text-white font-medium select-none pointer-events-none">
                      <span className="bg-black/60 px-2.5 py-1 rounded-full flex items-center gap-1 backdrop-blur-sm scale-90 group-hover:scale-100 transition-transform">
                        Tap to swap
                      </span>
                    </div>

                    {/* PiP Name Badge */}
                    <div className="absolute bottom-1.5 left-1.5 bg-black/60 backdrop-blur px-1.5 py-0.5 rounded text-[10px] text-slate-300 pointer-events-none select-none">
                      {!mainIsLocal ? "You" : remoteId}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </div>

      {/* ── Floating Premium Control Pill (WhatsApp / Instagram style) ── */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-max max-w-[90vw]">
        <div className="flex items-center gap-3 bg-slate-950/75 border border-white/10 px-5 py-3 rounded-full backdrop-blur-xl shadow-2xl ring-1 ring-white/5">
          {/* Microphone Mute Toggle */}
          <button
            onClick={handleToggleMic}
            className={`p-3 rounded-full border transition-all duration-200 active:scale-90 ${
              micEnabled 
                ? "bg-white/10 border-white/10 hover:bg-white/20 text-white" 
                : "bg-red-500/20 border-red-500/30 hover:bg-red-500/30 text-red-400"
            }`}
            title={micEnabled ? "Mute Microphone" : "Unmute Microphone"}
          >
            {micEnabled ? <Mic className="w-4.5 h-4.5" /> : <MicOff className="w-4.5 h-4.5" />}
          </button>

          {/* Camera Mute Toggle */}
          <button
            onClick={handleToggleCam}
            className={`p-3 rounded-full border transition-all duration-200 active:scale-90 ${
              camEnabled 
                ? "bg-white/10 border-white/10 hover:bg-white/20 text-white" 
                : "bg-red-500/20 border-red-500/30 hover:bg-red-500/30 text-red-400"
            }`}
            title={camEnabled ? "Turn Off Camera" : "Turn On Camera"}
          >
            {camEnabled ? <Video className="w-4.5 h-4.5" /> : <VideoOff className="w-4.5 h-4.5" />}
          </button>

          {/* Flip Camera (Mobile only) */}
          {isMobile && cameras.length >= 2 && (
            <button
              onClick={handleFlipCamera}
              className="p-3 rounded-full border bg-white/10 border-white/10 hover:bg-white/20 text-white transition-all duration-200 active:scale-90"
              title="Flip Camera"
            >
              <SwitchCamera className="w-4.5 h-4.5" />
            </button>
          )}

          {/* Screen Share (Desktop only) */}
          {!isMobile && (
            <button
              onClick={handleToggleScreenShare}
              className={`p-3 rounded-full border transition-all duration-200 active:scale-90 ${
                screenShareEnabled 
                  ? "bg-emerald-500/20 border-emerald-500/30 hover:bg-emerald-500/30 text-emerald-400" 
                  : "bg-white/10 border-white/10 hover:bg-white/20 text-white"
              }`}
              title={screenShareEnabled ? "Stop Sharing" : "Share Screen"}
            >
              {screenShareEnabled ? <MonitorOff className="w-4.5 h-4.5" /> : <Monitor className="w-4.5 h-4.5" />}
            </button>
          )}

          {/* Settings Panel Toggle */}
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={`p-3 rounded-full border transition-all duration-200 active:scale-90 ${
              showSettings 
                ? "bg-white/20 border-white/30 text-white" 
                : "bg-white/10 border-white/10 hover:bg-white/20 text-slate-300 hover:text-white"
            }`}
            title="Device Settings"
          >
            <Settings className="w-4.5 h-4.5" />
          </button>

          {/* Call Disconnect / Hangup Button */}
          <button
            onClick={handleDisconnect}
            className="p-3 rounded-full bg-red-600 hover:bg-red-500 active:scale-90 text-white shadow-lg shadow-red-600/30 hover:shadow-red-500/40 transition-all duration-200 border border-red-500/20"
            title="Leave Call"
          >
            <PhoneOff className="w-4.5 h-4.5 rotate-[135deg]" />
          </button>
        </div>
      </div>

      {/* ── Settings Dropdown Panel (Glassmorphism Overlay) ── */}
      {showSettings && (
        <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-md z-30 flex items-center justify-center p-6 transition-all duration-300">
          <div className="w-full max-w-md bg-slate-900/90 border border-white/10 rounded-xl p-6 shadow-2xl relative">
            <h3 className="text-base font-bold text-slate-100 mb-5 flex items-center gap-2">
              <Settings className="w-4 h-4 text-emerald-400" /> Device & Audio Settings
            </h3>

            <div className="flex flex-col gap-4">
              {/* Camera selection */}
              <div>
                <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider block mb-1.5">Camera Input</label>
                <div className="relative">
                  <select 
                    value={selectedCam} 
                    onChange={e => switchCamera(e.target.value)}
                    className="w-full bg-slate-800/80 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none appearance-none pr-8 cursor-pointer"
                  >
                    {cameras.length === 0 ? (
                      <option>Default camera</option>
                    ) : (
                      cameras.map(c => <option key={c.deviceId} value={c.deviceId}>{c.label || `Camera ${c.deviceId.slice(0, 4)}`}</option>)
                    )}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                </div>
              </div>

              {/* Microphone selection */}
              <div>
                <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider block mb-1.5">Microphone Input</label>
                <div className="relative">
                  <select 
                    value={selectedMic} 
                    onChange={e => switchMic(e.target.value)}
                    className="w-full bg-slate-800/80 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none appearance-none pr-8 cursor-pointer"
                  >
                    {microphones.length === 0 ? (
                      <option>Default microphone</option>
                    ) : (
                      microphones.map(m => <option key={m.deviceId} value={m.deviceId}>{m.label || `Microphone ${m.deviceId.slice(0, 4)}`}</option>)
                    )}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                </div>
              </div>

              {/* Speaker selection */}
              <div>
                <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider block mb-1.5">Speaker/Output</label>
                <div className="relative">
                  <select 
                    value={selectedSpeaker} 
                    onChange={e => switchSpeaker(e.target.value)}
                    className="w-full bg-slate-800/80 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none appearance-none pr-8 cursor-pointer"
                  >
                    {speakers.length === 0 ? (
                      <option>System Default speaker</option>
                    ) : (
                      speakers.map(s => <option key={s.deviceId} value={s.deviceId}>{s.label || `Speaker ${s.deviceId.slice(0, 4)}`}</option>)
                    )}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowSettings(false)}
              className="mt-6 w-full py-2 bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-bold rounded-lg text-xs transition-all shadow-md shadow-emerald-500/10"
            >
              Apply Changes
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Track Render Helpers ──
function VideoTrackRenderer({ track }: { track: RemoteVideoTrack | LocalVideoTrack }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    track.attach(el);
    return () => {
      track.detach(el);
    };
  }, [track]);

  return <video ref={ref} autoPlay playsInline className="w-full h-full object-cover rounded-xl" />;
}

function AudioTrackRenderer({ track, sinkId }: { track: RemoteAudioTrack | LocalAudioTrack; sinkId?: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    track.attach(el);

    // Force HTML5 Audio element play to trigger audio playout
    el.play().catch((err: any) => {
      console.warn("[AudioTrackRenderer] Explicit play() call failed (likely browser autoplay restriction):", err);
    });

    if (sinkId && typeof (el as any).setSinkId === "function") {
      (el as any).setSinkId(sinkId).catch((err: any) => {
        console.warn("[AudioTrackRenderer] Failed to set sinkId on audio output element:", err);
      });
    }

    return () => {
      track.detach(el);
    };
  }, [track, sinkId]);

  return (
    <audio 
      ref={ref} 
      autoPlay 
      playsInline
      className="absolute w-px h-px opacity-0 pointer-events-none"
      style={{ top: "-10px", left: "-10px" }}
    />
  );
}

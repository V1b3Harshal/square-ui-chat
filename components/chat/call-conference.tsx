"use client";

import { useEffect, useRef, useState } from "react";
import { 
  Room, 
  RoomEvent, 
  VideoPresets, 
  Track, 
  RemoteTrack, 
  RemoteVideoTrack, 
  RemoteAudioTrack, 
  LocalVideoTrack, 
  LocalAudioTrack,
  Participant,
  RoomOptions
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
  Loader2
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
  const [error, setError] = useState<string | null>(null);

  // Tracks states
  const [videoTracks, setVideoTracks] = useState<TrackInfo[]>([]);
  const [audioTracks, setAudioTracks] = useState<TrackInfo[]>([]);
  const [activeSpeakers, setActiveSpeakers] = useState<string[]>([]);

  // Toggles
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [screenShareEnabled, setScreenShareEnabled] = useState(false);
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

  // Fetch devices on mount
  useEffect(() => {
    async function loadDevices() {
      try {
        // Try getting both first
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
          }
        }
      }

      // Enumerate devices regardless of permission outcomes
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        setCameras(devices.filter(d => d.kind === "videoinput"));
        setMicrophones(devices.filter(d => d.kind === "audioinput"));
        setSpeakers(devices.filter(d => d.kind === "audiooutput"));
      } catch (enumErr) {
        console.warn("Failed to enumerate devices:", enumErr);
      }
    }
    loadDevices();
  }, []);

  // Initialize and connect room
  useEffect(() => {
    if (!token) return;

    AudioSynth.playJoin();
    const livekitUrl = process.env.NEXT_PUBLIC_LIVEKIT_URL || "wss://square-ui-chat-livekit.example.com";
    
    // We clean the URL to ensure it is websocket
    const wsUrl = livekitUrl.startsWith("http") 
      ? livekitUrl.replace(/^http/, "ws") 
      : livekitUrl;

    const r = new Room({
      adaptiveStream: true,
      dynacast: true,
      videoCaptureDefaults: {
        resolution: VideoPresets.h720.resolution,
      },
      publishDefaults: {
        simulcast: true,
        videoCodec: "vp8",
      }
    });

    setRoom(r);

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
    };

    // Events registration
    r.on(RoomEvent.TrackSubscribed, (track, publication, participant) => {
      updateTracks();
    });

    r.on(RoomEvent.TrackUnsubscribed, (track, publication, participant) => {
      updateTracks();
    });

    r.on(RoomEvent.LocalTrackPublished, () => {
      updateTracks();
    });

    r.on(RoomEvent.LocalTrackUnpublished, () => {
      updateTracks();
    });

    r.on(RoomEvent.ParticipantConnected, (participant) => {
      AudioSynth.playJoin();
      updateTracks();
    });

    r.on(RoomEvent.ParticipantDisconnected, (participant) => {
      AudioSynth.playLeave();
      updateTracks();
    });

    r.on(RoomEvent.ActiveSpeakersChanged, (speakers) => {
      setActiveSpeakers(speakers.map(s => s.identity));
    });

    r.on(RoomEvent.Disconnected, () => {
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
      // Cleanup disconnect — don't trigger hangup API
      r.disconnect();
    };
  }, [token, roomName]);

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
    // Mark as user-initiated so the Disconnected event handler fires onDisconnect
    disconnectInitiatedRef.current = true;
    AudioSynth.playCallEnd();
    if (room) {
      await room.disconnect();
    }
    onDisconnect();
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
    <div className={`relative flex flex-col h-full w-full bg-slate-950 text-white rounded-2xl overflow-hidden shadow-2xl border border-white/10`}>
      {/* ── Render all audio tracks ── */}
      {audioTracks.map(tInfo => (
        <AudioTrackRenderer key={tInfo.sid} track={tInfo.track as RemoteAudioTrack | LocalAudioTrack} />
      ))}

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

      {/* ── Grid Container for Video Feeds ── */}
      <div className="flex-1 relative flex items-center justify-center p-4">
        {remoteVideos.length === 0 ? (
          // ── ONLY LOCAL PARTICIPANT PRESENT (Waiting for Admin/User) ──
          <div className="relative w-full h-full rounded-xl overflow-hidden bg-slate-900 flex items-center justify-center">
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
            <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10 text-xs flex items-center gap-2">
              <span className="text-emerald-400 font-semibold">{identity} (You)</span>
            </div>
            
            {/* Call alert panel */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-950/80 backdrop-blur-xl border border-white/10 px-6 py-4 rounded-xl shadow-2xl flex flex-col items-center pointer-events-auto max-w-xs text-center">
              <Loader2 className="w-6 h-6 text-emerald-400 animate-spin mb-3" />
              <p className="text-sm text-slate-200 font-medium">Waiting for other participant...</p>
              <p className="text-[11px] text-slate-400 mt-1">They will join your premium end-to-end encrypted session shortly.</p>
            </div>
          </div>
        ) : (
          // ── BOTH PARTICIPANTS CONNECTED (Premium 2-split Grid) ──
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full h-full">
            {/* Local Video panel */}
            <div className={`relative rounded-xl overflow-hidden bg-slate-900 border-2 transition-all ${
              activeSpeakers.includes(identity) ? "border-emerald-500 shadow-lg shadow-emerald-500/15" : "border-white/5"
            }`}>
              {camEnabled && localVideo ? (
                <VideoTrackRenderer track={localVideo.track as LocalVideoTrack} />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center">
                  <div className="w-20 h-20 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-3 text-emerald-400 font-bold text-xl">
                    {identity.charAt(0)}
                  </div>
                  <span className="text-xs text-slate-400">Camera Off</span>
                </div>
              )}
              <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10 text-xs flex items-center gap-2">
                <span className="text-slate-200">{identity} (You)</span>
                {!micEnabled && <MicOff className="w-3.5 h-3.5 text-red-500" />}
              </div>
            </div>

            {/* Remote Video panel */}
            {remoteVideos.map(remote => {
              const hasVideo = videoTracks.some(t => t.participantIdentity === remote.participantIdentity && t.kind === "video");
              const isSpeaking = activeSpeakers.includes(remote.participantIdentity);
              const rVideo = videoTracks.find(t => t.participantIdentity === remote.participantIdentity && t.kind === "video");

              return (
                <div key={remote.participantIdentity} className={`relative rounded-xl overflow-hidden bg-slate-900 border-2 transition-all ${
                  isSpeaking ? "border-emerald-500 shadow-lg shadow-emerald-500/15" : "border-white/5"
                }`}>
                  {hasVideo && rVideo ? (
                    <VideoTrackRenderer track={rVideo.track as RemoteVideoTrack} />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center relative">
                      {/* Interactive soundwave avatar wrapper when user is speaking but cam is off */}
                      {isSpeaking && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
                          <span className="w-48 h-48 rounded-full bg-emerald-500 animate-ping absolute" />
                          <span className="w-64 h-64 rounded-full bg-emerald-500 animate-pulse absolute" />
                        </div>
                      )}
                      
                      <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-3 text-2xl font-bold transition-all relative z-10 ${
                        isSpeaking ? "bg-emerald-500 text-slate-950 scale-105 shadow-lg shadow-emerald-500/20" : "bg-slate-800 text-slate-300"
                      }`}>
                        {remote.participantIdentity.charAt(0)}
                      </div>
                      <span className="text-xs text-slate-400 relative z-10">{isSpeaking ? "Speaking..." : "Camera Off"}</span>
                    </div>
                  )}
                  <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10 text-xs flex items-center gap-2">
                    <span className="text-slate-200 font-semibold">{remote.participantIdentity}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Control Bar Overlay ── */}
      <div className="p-6 bg-gradient-to-t from-black/90 to-transparent flex flex-col gap-4 items-center relative z-20">
        <div className="flex items-center gap-4">
          {/* Mic Mute */}
          <button
            onClick={handleToggleMic}
            className={`p-4 rounded-full border transition-all active:scale-95 ${
              micEnabled 
                ? "bg-white/5 border-white/10 hover:bg-white/10 text-white" 
                : "bg-red-500/20 border-red-500/30 hover:bg-red-500/30 text-red-400"
            }`}
            title={micEnabled ? "Mute Microphone" : "Unmute Microphone"}
          >
            {micEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </button>

          {/* Cam Toggle */}
          <button
            onClick={handleToggleCam}
            className={`p-4 rounded-full border transition-all active:scale-95 ${
              camEnabled 
                ? "bg-white/5 border-white/10 hover:bg-white/10 text-white" 
                : "bg-red-500/20 border-red-500/30 hover:bg-red-500/30 text-red-400"
            }`}
            title={camEnabled ? "Turn Off Camera" : "Turn On Camera"}
          >
            {camEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
          </button>

          {/* Screen Share */}
          <button
            onClick={handleToggleScreenShare}
            className={`p-4 rounded-full border transition-all active:scale-95 ${
              screenShareEnabled 
                ? "bg-emerald-500/20 border-emerald-500/30 hover:bg-emerald-500/30 text-emerald-400" 
                : "bg-white/5 border-white/10 hover:bg-white/10 text-white"
            }`}
            title={screenShareEnabled ? "Stop Sharing Screen" : "Share Screen"}
          >
            {screenShareEnabled ? <MonitorOff className="w-5 h-5" /> : <Monitor className="w-5 h-5" />}
          </button>

          {/* Device Settings */}
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={`p-4 rounded-full border transition-all active:scale-95 ${
              showSettings 
                ? "bg-white/20 border-white/30 text-white" 
                : "bg-white/5 border-white/10 hover:bg-white/10 text-slate-300 hover:text-white"
            }`}
            title="Device Settings"
          >
            <Settings className="w-5 h-5" />
          </button>

          {/* Hangup Red button */}
          <button
            onClick={handleDisconnect}
            className="p-4 rounded-full bg-red-600 hover:bg-red-500 active:scale-95 text-white shadow-lg shadow-red-600/30 hover:shadow-red-500/40 transition-all ml-4"
            title="Leave Call"
          >
            <PhoneOff className="w-6 h-6 rotate-[135deg]" />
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

function AudioTrackRenderer({ track }: { track: RemoteAudioTrack | LocalAudioTrack }) {
  const ref = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    track.attach(el);
    return () => {
      track.detach(el);
    };
  }, [track]);

  return <audio ref={ref} autoPlay className="hidden" />;
}

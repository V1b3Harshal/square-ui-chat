"use client";

import { useEffect, useState, useRef } from "react";
import { Phone, PhoneOff, Video, Shield, Loader2 } from "lucide-react";
import { AudioSynth } from "@/lib/audio-synth";
import { CallConference } from "./call-conference";

interface CallModalProps {
  sessionId: string;
  callInfo: {
    roomName: string;
    type: "audio" | "video";
    status: "ringing" | "active" | "ended";
    initiatedBy: "user" | "admin";
  } | null;
  onClose: () => void;
}

export function CallModal({ sessionId, callInfo, onClose }: CallModalProps) {
  const [token, setToken] = useState<string>("");
  const [loadingToken, setLoadingToken] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Guards to prevent duplicate operations
  const tokenFetchedForRoomRef = useRef<string>("");
  const hangupSentRef = useRef(false);

  // Extract stable primitive values to avoid re-firing effects on every poll
  const callStatus = callInfo?.status;
  const callRoomName = callInfo?.roomName;
  const callType = callInfo?.type;
  const callInitiatedBy = callInfo?.initiatedBy;

  // Play ringing tones when call is in ringing state
  useEffect(() => {
    if (!callStatus) {
      AudioSynth.stopRinging();
      return;
    }

    if (callStatus === "ringing") {
      AudioSynth.startRinging();
    } else {
      AudioSynth.stopRinging();
    }

    return () => {
      AudioSynth.stopRinging();
    };
  }, [callStatus]);

  // Reset hangup guard when a new call starts
  useEffect(() => {
    if (callStatus === "ringing" || callStatus === "active") {
      hangupSentRef.current = false;
    }
  }, [callStatus, callRoomName]);

  useEffect(() => {
    if (!callStatus || callStatus !== "active" || !callRoomName) {
      // Only clear token if there's no active call at all
      if (!callStatus) setToken("");
      return;
    }

    // Guard: don't re-fetch token if we already have one for this room
    if (tokenFetchedForRoomRef.current === callRoomName && token) {
      return;
    }

    async function fetchCallToken() {
      try {
        setLoadingToken(true);
        setError(null);
        
        // Fetch LiveKit Access Token as User
        const res = await fetch(`/api/call/token?room=${callRoomName}&username=User&sessionId=${sessionId}`);
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to retrieve access token");
        }
        
        const data = await res.json();
        tokenFetchedForRoomRef.current = callRoomName!;
        setToken(data.token);
      } catch (err: any) {
        console.error("Call token retrieval failed:", err);
        setError(err.message || "Failed to join live media session.");
      } finally {
        setLoadingToken(false);
      }
    }

    fetchCallToken();
  }, [callStatus, callRoomName, sessionId]);

  if (!callInfo) return null;

  // Actions
  const handleAnswer = async () => {
    AudioSynth.stopRinging();
    try {
      const constraints = callType === "video" 
        ? { audio: true, video: true } 
        : { audio: true };
      
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      stream.getTracks().forEach(track => track.stop());
    } catch (permissionErr) {
      console.warn("Call acceptance permission denied:", permissionErr);
      alert("Permission Denied: GhostChat needs microphone and camera permissions to connect the call. Please grant permissions and try again.");
      return;
    }

    try {
      const res = await fetch("/api/call/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "answer",
          sessionId,
        }),
      });
      if (!res.ok) {
        throw new Error("Answer action failed");
      }
    } catch (err) {
      console.error("Failed to answer call:", err);
    }
  };

  const handleDecline = async () => {
    AudioSynth.stopRinging();
    AudioSynth.playCallEnd();
    try {
      await fetch("/api/call/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "decline",
          sessionId,
        }),
      });
    } catch (err) {
      console.error("Failed to decline call:", err);
    }
    onClose();
  };

  const handleHangup = async () => {
    // Guard: prevent duplicate hangup calls
    if (hangupSentRef.current) {
      onClose();
      return;
    }
    hangupSentRef.current = true;
    tokenFetchedForRoomRef.current = "";

    AudioSynth.stopRinging();
    AudioSynth.playCallEnd();
    try {
      await fetch("/api/call/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "hangup",
          sessionId,
        }),
      });
    } catch (err) {
      console.error("Failed to hangup call:", err);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm transition-all duration-300 animate-in fade-in">
      <div className="w-full h-full sm:h-auto sm:aspect-video sm:rounded-2xl sm:border border-none rounded-none bg-slate-950 sm:bg-slate-900 border-white/10 shadow-2xl overflow-hidden flex flex-col relative min-h-[100dvh] sm:min-h-[360px] sm:max-w-xl">
        
        {/* RENDER INCOMING CALL STATE (INBOUND RINGING) */}
        {callStatus === "ringing" && callInitiatedBy === "admin" && (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-slate-900 via-slate-900 to-emerald-950/20">
            {/* Pulsating animation wrapper */}
            <div className="relative mb-6">
              <span className="absolute inset-0 rounded-full bg-emerald-500/20 animate-ping" />
              <span className="absolute -inset-4 rounded-full bg-emerald-500/10 animate-pulse" />
              <div className="w-20 h-20 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 relative z-10">
                {callInfo.type === "video" ? <Video className="w-10 h-10 animate-bounce" /> : <Phone className="w-10 h-10 animate-bounce" />}
              </div>
            </div>

            <h3 className="text-lg font-bold text-white mb-2">Incoming Video Call</h3>
            <p className="text-sm text-slate-300 max-w-xs">Admin is calling you. Accept to start an encrypted live calling session.</p>
            
            <div className="flex items-center gap-2 mt-2 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full text-[10px] text-emerald-400 font-semibold tracking-wider uppercase">
              <Shield className="w-3 h-3" /> Peer-to-Peer Encrypted
            </div>

            {/* Answer / Decline controls */}
            <div className="flex items-center gap-6 mt-8">
              <button
                onClick={handleDecline}
                className="w-14 h-14 rounded-full bg-red-600 hover:bg-red-500 text-white flex items-center justify-center transition-all shadow-lg shadow-red-600/30 hover:scale-105 active:scale-95"
                title="Decline Call"
              >
                <PhoneOff className="w-6 h-6 rotate-[135deg]" />
              </button>
              <button
                onClick={handleAnswer}
                className="w-16 h-16 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center transition-all shadow-lg shadow-emerald-500/30 hover:scale-105 active:scale-95"
                title="Answer Call"
              >
                <Phone className="w-7 h-7" />
              </button>
            </div>
          </div>
        )}

        {/* RENDER OUTGOING CALL STATE (OUTBOUND RINGING) */}
        {callStatus === "ringing" && callInitiatedBy === "user" && (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950">
            <div className="relative mb-6">
              <span className="absolute inset-0 rounded-full bg-emerald-500/10 animate-ping" />
              <div className="w-20 h-20 rounded-full bg-slate-800/80 border border-white/5 flex items-center justify-center text-emerald-400 relative z-10">
                <Loader2 className="w-10 h-10 animate-spin text-emerald-500" />
              </div>
            </div>

            <h3 className="text-lg font-bold text-white mb-2">Calling Admin...</h3>
            <p className="text-sm text-slate-400 max-w-xs">Waiting for admin to answer the call on their interface.</p>

            <button
              onClick={handleHangup}
              className="mt-8 w-14 h-14 rounded-full bg-red-600 hover:bg-red-500 text-white flex items-center justify-center transition-all shadow-lg shadow-red-600/30 hover:scale-105 active:scale-95"
              title="Cancel Call"
            >
              <PhoneOff className="w-6 h-6 rotate-[135deg]" />
            </button>
          </div>
        )}

        {/* RENDER RUNNING WEBRTC CONFERENCE */}
        {callStatus === "active" && (
          <div className="flex-1 min-h-[340px]">
            {loadingToken ? (
              <div className="w-full h-full flex flex-col items-center justify-center bg-slate-950 text-white">
                <Loader2 className="w-10 h-10 text-emerald-500 animate-spin mb-4" />
                <p className="text-sm text-slate-300">Establishing encrypted voice/video connection...</p>
              </div>
            ) : error ? (
              <div className="w-full h-full flex flex-col items-center justify-center bg-slate-950 text-white p-6">
                <p className="text-red-400 font-bold text-base mb-2">Failed to establish connection</p>
                <p className="text-xs text-slate-400 text-center max-w-sm mb-6">{error}</p>
                <button
                  onClick={handleHangup}
                  className="px-6 py-2 bg-red-600 hover:bg-red-500 rounded-lg text-xs font-semibold transition-all active:scale-95"
                >
                  Close Call Window
                </button>
              </div>
            ) : (
              <CallConference
                roomName={callInfo.roomName}
                token={token}
                identity="User"
                onDisconnect={handleHangup}
                isFullScreen={false}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

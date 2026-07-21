"use client";

import { useEffect, useState, useRef } from "react";
import { Phone, PhoneOff, Video, Shield, Loader2 } from "lucide-react";
import { AudioSynth } from "@/lib/audio-synth";
import { CallConference } from "./call-conference";

interface CallSignal {
  id: string;
  conversation_id: string;
  caller_id: string;
  receiver_id: string;
  status: "ringing" | "answered" | "declined" | "ended";
  room_name: string;
}

interface CallModalProps {
  sessionToken: string;
  currentUserId: string;
  currentUsername: string;
  callInfo: CallSignal | null;
  onClose: () => void;
  shadowUserId?: string; // For Admin Shadowing
}

export function CallModal({
  sessionToken,
  currentUserId,
  currentUsername,
  callInfo,
  onClose,
  shadowUserId
}: CallModalProps) {
  const [token, setToken] = useState<string>("");
  const [loadingToken, setLoadingToken] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tokenFetchedForRoomRef = useRef<string>("");
  const hangupSentRef = useRef(false);

  const callId = callInfo?.id;
  const callStatus = callInfo?.status;
  const callRoomName = callInfo?.room_name;
  const callType = "video"; // We can assume video client-side defaults or parse it if we want
  const isIncoming = callInfo ? callInfo.receiver_id === currentUserId : false;
  const isOutgoing = callInfo ? callInfo.caller_id === currentUserId : false;

  // Ringing SFX
  useEffect(() => {
    if (callStatus === "ringing" && isIncoming) {
      AudioSynth.startRinging();
    } else {
      AudioSynth.stopRinging();
    }
    return () => AudioSynth.stopRinging();
  }, [callStatus, isIncoming]);

  // Reset guard on new call session
  useEffect(() => {
    if (callStatus === "ringing" || callStatus === "answered") {
      hangupSentRef.current = false;
    }
  }, [callStatus, callRoomName]);

  // Fetch LiveKit connection token once when call is answered/active
  useEffect(() => {
    if (!callStatus || callStatus !== "answered" || !callRoomName) {
      if (!callStatus) setToken("");
      return;
    }
    if (tokenFetchedForRoomRef.current === callRoomName && token) return;

    const fetchToken = async () => {
      try {
        setLoadingToken(true);
        setError(null);
        
        const headers: Record<string, string> = {
          Authorization: `Bearer ${sessionToken}`,
        };
        if (shadowUserId) {
          headers["X-Shadow-As"] = shadowUserId;
        }

        const res = await fetch(`/api/call/token?room=${encodeURIComponent(callRoomName)}`, { headers });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Token acquisition failed");
        }
        const data = await res.json();
        tokenFetchedForRoomRef.current = callRoomName;
        setToken(data.token);
      } catch (err: any) {
        setError(err.message || "LiveKit connection failed");
      } finally {
        setLoadingToken(false);
      }
    };

    fetchToken();
  }, [callStatus, callRoomName, sessionToken, token, shadowUserId]);

  if (!callInfo) return null;

  const handleAnswer = async () => {
    AudioSynth.stopRinging();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      stream.getTracks().forEach((t) => t.stop());
    } catch {
      alert("Microphone and Camera permissions are required to answer the call.");
      return;
    }
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionToken}`,
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }

      await fetch("/api/call/respond", {
        method: "POST",
        headers,
        body: JSON.stringify({ action: "accept", callId }),
      });
    } catch (e) {
      console.error("Answer failed:", e);
    }
  };

  const handleDecline = async () => {
    AudioSynth.stopRinging();
    AudioSynth.playCallEnd();
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionToken}`,
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }

      await fetch("/api/call/respond", {
        method: "POST",
        headers,
        body: JSON.stringify({ action: "decline", callId }),
      });
    } catch (e) {
      console.error("Decline failed:", e);
    }
    onClose();
  };

  const handleHangup = async () => {
    if (hangupSentRef.current) {
      onClose();
      return;
    }
    hangupSentRef.current = true;
    tokenFetchedForRoomRef.current = "";
    AudioSynth.stopRinging();
    AudioSynth.playCallEnd();
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionToken}`,
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }

      await fetch("/api/call/respond", {
        method: "POST",
        headers,
        body: JSON.stringify({ action: "hangup", callId }),
      });
    } catch (e) {
      console.error("Hangup failed:", e);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex items-center justify-center select-none">
      {/* 1. Incoming call screen */}
      {callStatus === "ringing" && isIncoming && (
        <div className="flex flex-col items-center justify-center w-full h-full p-6 text-center bg-gradient-to-b from-slate-900 to-slate-950">
          <div className="relative mb-8">
            <span className="absolute inset-0 rounded-full bg-emerald-500/20 animate-ping" />
            <div className="w-24 h-24 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 relative z-10">
              <Video className="w-10 h-10" />
            </div>
          </div>
          <h3 className="text-lg font-bold text-white mb-1">Incoming Call</h3>
          <p className="text-sm text-slate-300 mb-3 max-w-xs">You have an incoming video call.</p>
          <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full text-[10px] text-emerald-400 font-semibold uppercase tracking-wide">
            <Shield className="w-3 h-3" /> Encrypted WebRTC Session
          </div>

          <div className="flex items-center gap-8 mt-10">
            <button
              onClick={handleDecline}
              className="w-14 h-14 rounded-full bg-red-600 flex items-center justify-center text-white shadow-lg shadow-red-600/30 active:scale-95 transition-transform"
              title="Decline"
            >
              <PhoneOff className="w-6 h-6 rotate-[135deg]" />
            </button>
            <button
              onClick={handleAnswer}
              className="w-16 h-16 rounded-full bg-emerald-500 flex items-center justify-center text-slate-950 shadow-lg shadow-emerald-500/30 active:scale-95 transition-transform"
              title="Answer"
            >
              <Phone className="w-7 h-7" />
            </button>
          </div>
        </div>
      )}

      {/* 2. Outgoing call screen */}
      {callStatus === "ringing" && isOutgoing && (
        <div className="flex flex-col items-center justify-center w-full h-full p-6 text-center bg-gradient-to-b from-slate-900 to-slate-950">
          <div className="relative mb-8">
            <span className="absolute inset-0 rounded-full bg-emerald-500/10 animate-ping" />
            <div className="w-24 h-24 rounded-full bg-slate-800 border border-white/5 flex items-center justify-center text-emerald-400 relative z-10">
              <Loader2 className="w-10 h-10 animate-spin text-emerald-500" />
            </div>
          </div>
          <h3 className="text-lg font-bold text-white mb-1">Calling…</h3>
          <p className="text-sm text-slate-400 mb-6 max-w-xs">Waiting for answer.</p>
          <button
            onClick={handleHangup}
            className="w-14 h-14 rounded-full bg-red-600 flex items-center justify-center text-white shadow-lg shadow-red-600/30 active:scale-95 transition-transform"
            title="Cancel"
          >
            <PhoneOff className="w-6 h-6 rotate-[135deg]" />
          </button>
        </div>
      )}

      {/* 3. Active Call Session */}
      {callStatus === "answered" && (
        <div className="w-full h-full">
          {loadingToken ? (
            <div className="w-full h-full flex flex-col items-center justify-center bg-black text-white">
              <Loader2 className="w-10 h-10 text-emerald-500 animate-spin mb-3" />
              <p className="text-sm text-slate-300">Connecting WebRTC Streams…</p>
            </div>
          ) : error ? (
            <div className="w-full h-full flex flex-col items-center justify-center bg-black text-white p-6">
              <p className="text-red-400 font-bold text-sm mb-1">Connection Failed</p>
              <p className="text-xs text-slate-400 text-center max-w-xs mb-5">{error}</p>
              <button
                onClick={handleHangup}
                className="px-5 py-2 bg-red-600 hover:bg-red-500 rounded-lg text-xs font-semibold active:scale-95 transition-transform"
              >
                Close Connection
              </button>
            </div>
          ) : (
            <CallConference
              roomName={callInfo.room_name}
              token={token}
              identity={currentUsername}
              onDisconnect={handleHangup}
              isFullScreen={true}
            />
          )}
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState, useRef, useCallback } from "react";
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

  const tokenFetchedForRoomRef = useRef<string>("");
  const hangupSentRef = useRef(false);

  const callStatus = callInfo?.status;
  const callRoomName = callInfo?.roomName;
  const callType = callInfo?.type;
  const callInitiatedBy = callInfo?.initiatedBy;

  /* Ringing sfx */
  useEffect(() => {
    if (callStatus === "ringing") {
      AudioSynth.startRinging();
    } else {
      AudioSynth.stopRinging();
    }
    return () => AudioSynth.stopRinging();
  }, [callStatus]);

  /* Reset guard on new call */
  useEffect(() => {
    if (callStatus === "ringing" || callStatus === "active") {
      hangupSentRef.current = false;
    }
  }, [callStatus, callRoomName]);

  /* Fetch token once when call becomes active */
  useEffect(() => {
    if (!callStatus || callStatus !== "active" || !callRoomName) {
      if (!callStatus) setToken("");
      return;
    }
    if (tokenFetchedForRoomRef.current === callRoomName && token) return;

    (async () => {
      try {
        setLoadingToken(true);
        setError(null);
        const res = await fetch(`/api/call/token?room=${callRoomName}&username=User&sessionId=${sessionId}`);
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Token failed");
        }
        const data = await res.json();
        tokenFetchedForRoomRef.current = callRoomName;
        setToken(data.token);
      } catch (err: any) {
        setError(err.message || "Connection failed");
      } finally {
        setLoadingToken(false);
      }
    })();
  }, [callStatus, callRoomName, sessionId, token]);

  if (!callInfo) return null;

  const handleAnswer = useCallback(async () => {
    AudioSynth.stopRinging();
    try {
      const constraints = callType === "video" ? { audio: true, video: true } : { audio: true };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      stream.getTracks().forEach((t) => t.stop());
    } catch {
      alert("Please allow microphone and camera permissions to join the call.");
      return;
    }
    try {
      await fetch("/api/call/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "answer", sessionId }),
      });
    } catch (e) {
      console.error(e);
    }
  }, [callType, sessionId]);

  const handleDecline = useCallback(async () => {
    AudioSynth.stopRinging();
    AudioSynth.playCallEnd();
    try {
      await fetch("/api/call/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "decline", sessionId }),
      });
    } catch (e) {
      console.error(e);
    }
    onClose();
  }, [sessionId, onClose]);

  const handleHangup = useCallback(async () => {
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
        body: JSON.stringify({ action: "hangup", sessionId }),
      });
    } catch (e) {
      console.error(e);
    }
    onClose();
  }, [sessionId, onClose]);

  /* ─── Fullscreen container identical for both users ─── */
  return (
    <div className="fixed inset-0 z-50 bg-black flex items-center justify-center">
      {/* Incoming ring screen */}
      {callStatus === "ringing" && callInitiatedBy === "admin" && (
        <div className="flex flex-col items-center justify-center w-full h-full p-6 text-center bg-gradient-to-b from-slate-900 to-slate-950">
          <div className="relative mb-8">
            <span className="absolute inset-0 rounded-full bg-emerald-500/20 animate-ping" />
            <div className="w-24 h-24 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 relative z-10">
              {callType === "video" ? <Video className="w-10 h-10" /> : <Phone className="w-10 h-10" />}
            </div>
          </div>
          <h3 className="text-lg font-bold text-white mb-1">Incoming Video Call</h3>
          <p className="text-sm text-slate-300 mb-3 max-w-xs">Admin is calling you. Accept to start an encrypted session.</p>
          <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full text-[10px] text-emerald-400 font-semibold uppercase tracking-wide">
            <Shield className="w-3 h-3" /> End-to-end encrypted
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

      {/* Outgoing ring screen */}
      {callStatus === "ringing" && callInitiatedBy === "user" && (
        <div className="flex flex-col items-center justify-center w-full h-full p-6 text-center bg-gradient-to-b from-slate-900 to-slate-950">
          <div className="relative mb-8">
            <span className="absolute inset-0 rounded-full bg-emerald-500/10 animate-ping" />
            <div className="w-24 h-24 rounded-full bg-slate-800 border border-white/5 flex items-center justify-center text-emerald-400 relative z-10">
              <Loader2 className="w-10 h-10 animate-spin text-emerald-500" />
            </div>
          </div>
          <h3 className="text-lg font-bold text-white mb-1">Calling Admin…</h3>
          <p className="text-sm text-slate-400 mb-6 max-w-xs">Waiting for admin to answer.</p>
          <button
            onClick={handleHangup}
            className="w-14 h-14 rounded-full bg-red-600 flex items-center justify-center text-white shadow-lg shadow-red-600/30 active:scale-95 transition-transform"
            title="Cancel"
          >
            <PhoneOff className="w-6 h-6 rotate-[135deg]" />
          </button>
        </div>
      )}

      {/* Active call */}
      {callStatus === "active" && (
        <div className="w-full h-full">
          {loadingToken ? (
            <div className="w-full h-full flex flex-col items-center justify-center bg-black text-white">
              <Loader2 className="w-10 h-10 text-emerald-500 animate-spin mb-3" />
              <p className="text-sm text-slate-300">Connecting…</p>
            </div>
          ) : error ? (
            <div className="w-full h-full flex flex-col items-center justify-center bg-black text-white p-6">
              <p className="text-red-400 font-bold text-sm mb-1">Connection failed</p>
              <p className="text-xs text-slate-400 text-center max-w-xs mb-5">{error}</p>
              <button
                onClick={handleHangup}
                className="px-5 py-2 bg-red-600 hover:bg-red-500 rounded-lg text-xs font-semibold active:scale-95 transition-transform"
              >
                Close
              </button>
            </div>
          ) : (
            <CallConference
              roomName={callInfo.roomName}
              token={token}
              identity="User"
              onDisconnect={handleHangup}
              isFullScreen={true}
            />
          )}
        </div>
      )}
    </div>
  );
}

"use client";

export const runtime = "edge";

import { useEffect, useState, use, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { CallConference } from "@/components/chat/call-conference";
import { Loader2, ShieldAlert } from "lucide-react";

interface PageProps {
  params: Promise<{
    room: string;
  }>;
}

export default function CallRoomPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const roomName = resolvedParams.room;
  const searchParams = useSearchParams();
  const router = useRouter();

  const sessionId = searchParams.get("sessionId");
  const role = searchParams.get("role") || "admin";

  const [token, setToken] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hangupSentRef = useRef(false);

  useEffect(() => {
    if (!roomName || !sessionId) {
      setError("Invalid call room parameters. Missing room or sessionId.");
      setLoading(false);
      return;
    }

    async function fetchToken() {
      try {
        setLoading(true);
        // Fetch LiveKit Access Token as Admin (or User if role is user)
        const username = role === "admin" ? "Admin" : "User";
        const res = await fetch(`/api/call/token?room=${roomName}&username=${username}&sessionId=${sessionId}`);
        
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to fetch room access token");
        }

        const data = await res.json();
        setToken(data.token);
      } catch (err: any) {
        console.error("Token fetch error:", err);
        setError(err.message || "Failed to establish secure WebRTC connection credentials.");
      } finally {
        setLoading(false);
      }
    }

    fetchToken();
  }, [roomName, sessionId, role]);

  const handleDisconnect = async () => {
    // Guard: prevent duplicate hangup calls
    if (hangupSentRef.current) return;
    hangupSentRef.current = true;

    try {
      // Call hangup status endpoint to end the call in Redis and update Telegram
      if (sessionId) {
        await fetch("/api/call/status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "hangup",
            sessionId,
          }),
        });
      }
    } catch (err) {
      console.error("Failed to notify call termination status:", err);
    }
    
    // Redirect or close tab
    if (typeof window !== "undefined") {
      // Try to close window if it was opened as a popup
      window.close();
      // Otherwise redirect to home
      setTimeout(() => {
        router.push("/");
      }, 300);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-white p-6">
        <Loader2 className="w-10 h-10 text-emerald-400 animate-spin mb-4" />
        <h2 className="text-base font-bold text-slate-100 animate-pulse">Starting Secure Call Room...</h2>
        <p className="text-xs text-slate-500 mt-2 font-mono">Verifying credentials & loading audio-video engines</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-white p-6">
        <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-6 text-red-400">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-bold text-red-400 mb-2">Access Denied</h2>
        <p className="text-sm text-slate-400 text-center max-w-sm mb-6 leading-relaxed">
          {error}
        </p>
        <button
          onClick={() => router.push("/")}
          className="px-6 py-2.5 bg-slate-800 hover:bg-slate-700 font-semibold rounded-lg text-xs transition-all text-slate-200"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  return (
    <main className="flex flex-col h-screen bg-slate-950 text-white overflow-hidden p-0 md:p-8">
      <div className="flex-1 max-w-6xl w-full mx-auto flex flex-col justify-center min-h-0 h-full">
        <CallConference 
          roomName={roomName}
          token={token}
          identity={role === "admin" ? "Admin" : "User"}
          onDisconnect={handleDisconnect}
          isFullScreen={true}
        />
      </div>
    </main>
  );
}

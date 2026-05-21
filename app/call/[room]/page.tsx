"use client";

export const runtime = "edge";

import type { Viewport } from "next";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#0f0f0f",
};

import { useEffect, useState, use, useRef, useCallback } from "react";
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
      setError("Invalid call room parameters.");
      setLoading(false);
      return;
    }

    async function fetchToken() {
      try {
        setLoading(true);
        const username = role === "admin" ? "Admin" : "User";
        const res = await fetch(`/api/call/token?room=${roomName}&username=${username}&sessionId=${sessionId}`);
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to fetch token");
        }
        const data = await res.json();
        setToken(data.token);
      } catch (err: any) {
        setError(err.message || "Connection failed");
      } finally {
        setLoading(false);
      }
    }

    fetchToken();
  }, [roomName, sessionId, role]);

  const handleDisconnect = useCallback(async () => {
    if (hangupSentRef.current) return;
    hangupSentRef.current = true;
    try {
      if (sessionId) {
        await fetch("/api/call/status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "hangup", sessionId }),
        });
      }
    } catch (err) {
      console.error(err);
    }
    if (typeof window !== "undefined") {
      window.close();
      setTimeout(() => router.push("/"), 300);
    }
  }, [sessionId, router]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen w-screen bg-black text-white">
        <Loader2 className="w-10 h-10 text-emerald-400 animate-spin mb-4" />
        <h2 className="text-base font-bold text-slate-100 animate-pulse">Starting Secure Call…</h2>
        <p className="text-xs text-slate-500 mt-2 font-mono">Verifying credentials</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-screen w-screen bg-black text-white p-6">
        <ShieldAlert className="w-10 h-10 text-red-500 mb-4" />
        <h2 className="text-lg font-bold text-red-400 mb-1">Access Denied</h2>
        <p className="text-sm text-slate-400 text-center max-w-sm mb-6">{error}</p>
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
    <main className="h-screen w-screen bg-black overflow-hidden">
      <CallConference
        roomName={roomName}
        token={token}
        identity={role === "admin" ? "Admin" : "User"}
        onDisconnect={handleDisconnect}
        isFullScreen={true}
      />
    </main>
  );
}

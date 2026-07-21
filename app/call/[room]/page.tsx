import type { Metadata, Viewport } from "next";
import { CallRoomContent } from "@/components/chat/call-room-content";

export const runtime = "edge";

export const metadata: Metadata = {
  title: "Secure Call Room — Hprime Messenger",
  description: "End-to-end encrypted video and audio conference call.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#0f0f0f",
};

interface PageProps {
  params: Promise<{
    room: string;
  }>;
}

export default async function Page({ params }: PageProps) {
  const resolvedParams = await params;
  return <CallRoomContent roomName={resolvedParams.room} />;
}

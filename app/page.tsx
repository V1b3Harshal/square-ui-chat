import type { Metadata, Viewport } from "next";
import { ChatAppClient } from "@/components/chat/chat-app-client";

export const metadata: Metadata = {
  title: "Hprime Messenger — Private & Secure Real-Time Chat",
  description: "Hprime Messenger provides secure, private 1-on-1 messaging, voice notes, file sharing, and video calls.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#0f0f0f",
};

export default function Page() {
  return <ChatAppClient />;
}

"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Download, Loader2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function SharedMediaPage() {
  const params = useParams();
  const id = params.id as string;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<any>(null);

  useEffect(() => {
    if (!id) return;
    async function fetchMedia() {
      try {
        const { data, error } = await supabase
          .from("messages")
          .select(`
            id,
            content,
            type,
            file_url,
            view_once,
            is_deleted,
            created_at,
            sender_id
          `)
          .eq("id", id)
          .single();

        if (error) throw error;
        if (!data) {
          setError("Media not found.");
          return;
        } 
        
        if (data.is_deleted) {
          setError("This media has been deleted.");
          return;
        } 
        
        if (data.view_once) {
          setError("View-once media cannot be shared.");
          return;
        } 
        
        if (!data.file_url) {
          setError("No media file attached to this message.");
          return;
        }

        // Fetch sender user profile
        let senderData = null;
        if (data.sender_id) {
          const { data: sender } = await supabase
            .from("users")
            .select("name, username, pfp_url")
            .eq("id", data.sender_id)
            .single();
          if (sender) {
            senderData = sender;
          }
        }

        setMessage({ ...data, sender: senderData });
      } catch (err: any) {
        console.error("Error fetching shared media:", err);
        setError("Failed to load shared media.");
      } finally {
        setLoading(false);
      }
    }
    fetchMedia();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center">
        <Loader2 className="size-8 text-primary animate-spin" />
        <span className="text-sm font-semibold text-zinc-400 mt-4">Loading shared media...</span>
      </div>
    );
  }

  if (error || !message) {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center p-6 text-center">
        <div className="size-16 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mb-6">
          <svg className="size-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
        </div>
        <h1 className="text-xl font-bold text-white mb-2">Unavailable Link</h1>
        <p className="text-sm text-zinc-400 max-w-sm leading-relaxed">{error || "This link is expired or invalid."}</p>
      </div>
    );
  }

  const isVideo = message.type === "video_note";
  const mediaUrl = message.file_url;
  const sender = message.sender || { name: "Ghost User", username: "ghost" };

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center relative overflow-hidden p-4 md:p-8">
      {/* Blurred background preview */}
      {!isVideo && (
        <div 
          className="absolute inset-0 opacity-15 blur-[100px] scale-110 pointer-events-none select-none z-0"
          style={{
            backgroundImage: `url(${mediaUrl})`,
            backgroundSize: "cover",
            backgroundPosition: "center"
          }}
        />
      )}

      <div className="relative z-10 w-full max-w-2xl bg-zinc-900/60 border border-white/10 backdrop-blur-xl rounded-3xl overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-300">
        {/* Sender Header info */}
        <div className="flex items-center justify-between p-5 border-b border-white/5 bg-black/10">
          <div className="flex items-center gap-3">
            <Avatar className="size-10 border border-white/10">
              {sender.pfp_url ? (
                <AvatarImage src={sender.pfp_url} alt={sender.name} />
              ) : null}
              <AvatarFallback className="text-xs bg-primary/10 text-primary font-bold">
                {sender.name.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col text-left">
              <span className="text-sm font-semibold text-white/95">{sender.name}</span>
              <span className="text-[11px] text-zinc-400">@{sender.username}</span>
            </div>
          </div>
          <a
            href={mediaUrl}
            download={isVideo ? "video.mp4" : "image.jpg"}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors shadow-md"
          >
            <Download className="size-4" />
            <span>Download</span>
          </a>
        </div>

        {/* Media Container */}
        <div className="p-4 md:p-6 flex items-center justify-center bg-black/30 min-h-[300px]">
          {isVideo ? (
            <video
              src={mediaUrl}
              controls
              autoPlay
              className="max-w-full max-h-[60vh] object-contain rounded-2xl shadow-xl"
            />
          ) : (
            <img
              src={mediaUrl}
              alt="Shared item"
              className="max-w-full max-h-[60vh] object-contain rounded-2xl shadow-xl"
            />
          )}
        </div>

        {/* Caption */}
        {message.content && (
          <div className="p-5 border-t border-white/5 bg-black/10 text-center select-text">
            <p className="text-[14px] text-zinc-200 whitespace-pre-wrap leading-relaxed max-w-lg mx-auto">
              {message.content}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

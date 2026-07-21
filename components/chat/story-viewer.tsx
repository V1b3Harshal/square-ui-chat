"use client";

import { useState, useEffect, useRef } from "react";
import { X, Send, Loader2 } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface UserProfile {
  id: string;
  username: string;
  name: string;
  role: string;
  pfpUrl: string | null;
  bio: string | null;
}

interface Story {
  text: string;
  gradient: string;
  emoji: string;
  timeAgo: string;
}

interface StoryViewerProps {
  recipient: UserProfile;
  isOpen: boolean;
  onClose: () => void;
  onSendReply: (replyText: string, storyText: string) => Promise<void>;
}

// Preset stories linked to different contacts or randomized for high-fidelity rendering
const STORIES_PRESETS: Story[] = [
  {
    text: "Building the future of messaging. Secure, fast, beautiful. 🚀✨",
    gradient: "from-pink-500 via-purple-600 to-indigo-700",
    emoji: "🔮",
    timeAgo: "2h ago"
  },
  {
    text: "Always coding, always learning. Coffee is my fuel. ☕💻",
    gradient: "from-amber-500 to-rose-600",
    emoji: "🔥",
    timeAgo: "4h ago"
  },
  {
    text: "Night walks in the virtual city. 🌌🚶‍♂️",
    gradient: "from-emerald-500 to-teal-700",
    emoji: "✨",
    timeAgo: "5h ago"
  },
  {
    text: "Decentralized architecture is the way. 🌐🔒",
    gradient: "from-blue-600 to-cyan-500",
    emoji: "🛡️",
    timeAgo: "1h ago"
  }
];

export function StoryViewer({
  recipient,
  isOpen,
  onClose,
  onSendReply
}: StoryViewerProps) {
  const [replyText, setReplyText] = useState("");
  const [progress, setProgress] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const progressTimerRef = useRef<number | null>(null);

  // Select a preset story based on the recipient's ID to keep it deterministic per user
  const storyIndex = Math.abs(
    recipient.id.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0)
  ) % STORIES_PRESETS.length;
  const currentStory = STORIES_PRESETS[storyIndex];

  // Story autoplay progress bar (5 seconds)
  useEffect(() => {
    if (!isOpen) return;

    setProgress(0);
    const duration = 5000; // 5 seconds
    const intervalTime = 50; // Update every 50ms
    const step = (intervalTime / duration) * 100;

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          onClose(); // Automatically close when finished
          return 100;
        }
        return prev + step;
      });
    }, intervalTime);

    progressTimerRef.current = timer as any;

    return () => {
      if (progressTimerRef.current) {
        clearInterval(progressTimerRef.current);
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || isSubmitting) return;

    // Pause timer while sending
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
    }

    setIsSubmitting(true);
    try {
      await onSendReply(replyText, currentStory.text);
      setReplyText("");
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-[9999] flex items-center justify-center p-4 md:p-6 animate-in fade-in duration-200">
      
      {/* Outer Click-to-Dismiss Zone */}
      <div className="absolute inset-0 cursor-pointer" onClick={onClose} />

      {/* Floating Story Container */}
      <div 
        className="w-full max-w-[400px] aspect-[9/16] bg-zinc-950 rounded-[32px] border-[6px] border-zinc-800 shadow-2xl relative overflow-hidden flex flex-col justify-between p-4 z-10 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Top Header & Progress */}
        <div className="w-full space-y-3 z-10">
          
          {/* Progress Indicator */}
          <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden flex">
            <div 
              className="h-full bg-white transition-all duration-75 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* User Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Avatar className="size-9 border border-white/20">
                {recipient.pfpUrl ? (
                  <AvatarImage src={recipient.pfpUrl} alt={recipient.name} />
                ) : null}
                <AvatarFallback className="bg-primary/20 text-primary font-bold text-xs uppercase">
                  {recipient.name?.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col text-left">
                <span className="font-bold text-xs text-white leading-none">{recipient.name}</span>
                <span className="text-[10px] text-white/60 leading-normal mt-0.5">{currentStory.timeAgo}</span>
              </div>
            </div>

            <button 
              onClick={onClose}
              className="p-1 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Mid Story Card content */}
        <div className={cn(
          "absolute inset-0 bg-gradient-to-br flex flex-col items-center justify-center p-8 text-center text-white",
          currentStory.gradient
        )}>
          {/* Large floating visual emoji */}
          <span className="text-6xl mb-6 select-none animate-bounce duration-[2000ms]">{currentStory.emoji}</span>
          <p className="font-bold text-xl leading-snug drop-shadow-md select-text">
            "{currentStory.text}"
          </p>
        </div>

        {/* Bottom Reply Composer */}
        <form onSubmit={handleSubmit} className="w-full flex items-center gap-2 z-10 mt-auto pt-2 bg-gradient-to-t from-zinc-950 via-zinc-950/80 to-transparent">
          <input 
            type="text" 
            placeholder={`Reply to ${recipient.name}'s story...`}
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            disabled={isSubmitting}
            className="flex-1 px-4 py-2.5 rounded-full bg-white/10 border border-white/20 text-xs text-white placeholder:text-white/60 focus:outline-none focus:ring-1 focus:ring-white/40 disabled:opacity-50"
          />
          <button 
            type="submit"
            disabled={!replyText.trim() || isSubmitting}
            className="p-2.5 rounded-full bg-white text-zinc-950 hover:bg-white/90 transition-all disabled:opacity-50 disabled:hover:bg-white active:scale-95 flex items-center justify-center"
          >
            {isSubmitting ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Send className="size-3.5" />
            )}
          </button>
        </form>

      </div>

    </div>
  );
}

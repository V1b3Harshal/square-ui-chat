"use client";

import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { 
  X, 
  MoreVertical, 
  Download, 
  Reply as ReplyIcon, 
  Share2, 
  Trash2, 
  Copy, 
  ExternalLink, 
  ChevronLeft, 
  ChevronRight,
  Film
} from "lucide-react";

interface Message {
  id: string;
  content: string;
  sender: "user" | "ai";
  timestamp: Date;
  imageUrl?: string;
  videoUrl?: string;
  type?: string;
  viewOnce?: boolean;
  isOpened?: boolean;
}

interface MediaViewerGalleryProps {
  messages: Message[];
  activeMessageId: string;
  onClose: () => void;
  currentUser: any;
  partnerName: string;
  onReply?: (m: any) => void;
  onForwardInitiated?: (m: any) => void;
  onDeleteMessage?: (id: string) => void;
  sessionToken?: string | null;
}

export function MediaViewerGallery({
  messages,
  activeMessageId,
  onClose,
  currentUser,
  partnerName,
  onReply,
  onForwardInitiated,
  onDeleteMessage,
  sessionToken
}: MediaViewerGalleryProps) {
  // Filter messages that have valid media attachments
  const mediaMessages = messages.filter(
    (m) => (m.imageUrl && !m.imageUrl.includes("sticker")) || (m.videoUrl && m.type === "video_note")
  );

  const initialIndex = mediaMessages.findIndex((m) => m.id === activeMessageId);
  const [activeIndex, setActiveIndex] = useState(initialIndex !== -1 ? initialIndex : 0);
  const [showMenu, setShowMenu] = useState(false);
  const [copied, setCopied] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);

  const currentMsg = mediaMessages[activeIndex];
  const isVideo = currentMsg?.type === "video_note" && currentMsg?.videoUrl;
  const mediaUrl = isVideo ? currentMsg?.videoUrl : currentMsg?.imageUrl;
  const isUserSender = currentMsg?.sender === "user";

  // Auto-close menu when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Keyboard navigation listeners
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft") {
        handlePrev();
      } else if (e.key === "ArrowRight") {
        handleNext();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, mediaMessages.length]);

  if (!currentMsg || !mediaUrl) return null;

  const formattedTime = new Date(currentMsg.timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });

  const handlePrev = () => {
    if (activeIndex > 0) {
      setActiveIndex(activeIndex - 1);
      setShowMenu(false);
    }
  };

  const handleNext = () => {
    if (activeIndex < mediaMessages.length - 1) {
      setActiveIndex(activeIndex + 1);
      setShowMenu(false);
    }
  };

  // Touch Swipe Gesture support for mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    const threshold = 50; // swipe offset threshold
    if (diff > threshold) {
      handleNext();
    } else if (diff < -threshold) {
      handlePrev();
    }
    touchStartX.current = null;
  };

  const handleCopyLink = async () => {
    try {
      const shareUrl = `${window.location.origin}/share/media/${currentMsg.id}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (err) {
      console.error("Failed to copy URL:", err);
    }
  };

  const handleLocalDelete = () => {
    if (onDeleteMessage) {
      onDeleteMessage(currentMsg.id);
      // If deleted last remaining item, close gallery. Otherwise shift focus.
      if (mediaMessages.length <= 1) {
        onClose();
      } else {
        // Shift active index to remaining adjacent item
        if (activeIndex >= mediaMessages.length - 1) {
          setActiveIndex(mediaMessages.length - 2);
        }
      }
      setShowMenu(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-[250] bg-black/99 backdrop-blur-md flex flex-col justify-between select-none animate-in fade-in duration-200"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onClick={() => setShowMenu(false)}
    >
      {/* Top Header Overlay */}
      <div 
        className="absolute top-0 inset-x-0 z-10 flex items-center justify-between p-4 bg-gradient-to-b from-black/90 via-black/40 to-transparent text-white px-6 pt-6 animate-in slide-in-from-top-3 duration-250"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col text-left">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-white/50">
            {mediaMessages.length > 1 ? `${activeIndex + 1} of ${mediaMessages.length}` : (isVideo ? "Video Note" : "Photo")}
          </span>
          <span className="text-[13px] font-semibold text-white/90">
            {isUserSender ? "You" : partnerName} • {formattedTime}
          </span>
        </div>
        
        {/* Actions Section */}
        <div className="flex items-center gap-2 relative">
          <a
            href={mediaUrl}
            download={isVideo ? "video.mp4" : "image.jpg"}
            target="_blank"
            rel="noreferrer"
            className="size-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shadow-md"
            title="Download"
          >
            <Download className="size-4.5" />
          </a>
          
          <button
            onClick={() => setShowMenu(!showMenu)}
            className={cn(
              "size-10 rounded-full text-white flex items-center justify-center transition-colors cursor-pointer shadow-md",
              showMenu ? "bg-white/20" : "bg-white/10 hover:bg-white/20"
            )}
            title="Menu options"
          >
            <MoreVertical className="size-4.5" />
          </button>

          <button
            onClick={onClose}
            className="size-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shadow-md"
            title="Close"
          >
            <X className="size-4.5" />
          </button>

          {/* Ellipsis Menu Dropdown */}
          {showMenu && (
            <div 
              ref={menuRef}
              className="absolute right-0 top-12 w-48 bg-zinc-900/95 border border-white/10 backdrop-blur-md shadow-2xl rounded-2xl p-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150 text-white text-[13px]"
            >
              {onReply && (
                <button
                  onClick={() => {
                    onReply(currentMsg);
                    onClose();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-white/10 text-left transition-colors font-medium text-white/90"
                >
                  <ReplyIcon className="size-4 text-white/50" />
                  <span>Reply</span>
                </button>
              )}
              {onForwardInitiated && (
                <button
                  onClick={() => {
                    onForwardInitiated(currentMsg);
                    onClose();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-white/10 text-left transition-colors font-medium text-white/90"
                >
                  <Share2 className="size-4 text-white/50" />
                  <span>Forward</span>
                </button>
              )}
              <button
                onClick={handleCopyLink}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-white/10 text-left transition-colors font-medium text-white/90"
              >
                <div className="flex items-center gap-2.5">
                  <Copy className="size-4 text-white/50" />
                  <span>Copy Link</span>
                </div>
                {copied && <span className="text-[10px] text-emerald-400 font-bold">Copied</span>}
              </button>
              <a
                href={mediaUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-white/10 text-left transition-colors font-medium text-white/90"
              >
                <ExternalLink className="size-4 text-white/50" />
                <span>Open in New Tab</span>
              </a>
              {isUserSender && onDeleteMessage && (
                <button
                  onClick={handleLocalDelete}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-500/25 text-rose-400 text-left transition-colors font-medium"
                >
                  <Trash2 className="size-4 text-rose-400/80" />
                  <span>Delete Message</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Center Media Item & Side Navigation Arrows */}
      <div className="flex-grow flex items-center justify-between px-2 md:px-6 relative h-full">
        {/* Left Nav Arrow */}
        {mediaMessages.length > 1 && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              handlePrev();
            }}
            disabled={activeIndex === 0}
            className={cn(
              "absolute left-4 z-20 size-11 rounded-full bg-black/40 hover:bg-black/75 border border-white/5 text-white flex items-center justify-center transition-all cursor-pointer hidden md:flex active:scale-95 disabled:opacity-0 disabled:pointer-events-none",
              activeIndex === 0 && "opacity-0 pointer-events-none"
            )}
            title="Previous"
          >
            <ChevronLeft className="size-6" />
          </button>
        )}

        {/* Media Box */}
        <div className="w-full h-full flex items-center justify-center p-2 md:p-12" onClick={() => onClose()}>
          {isVideo ? (
            <video
              src={mediaUrl}
              controls
              autoPlay
              onClick={(e) => e.stopPropagation()}
              className="max-w-full max-h-[75vh] object-contain rounded-lg md:rounded-2xl shadow-2xl border border-white/5 animate-in zoom-in-95 duration-250"
            />
          ) : (
            <img
              src={mediaUrl}
              alt="fullscreen view"
              draggable={false}
              onClick={(e) => e.stopPropagation()}
              className="max-w-full max-h-[75vh] object-contain rounded-lg md:rounded-2xl shadow-2xl border border-white/5 animate-in zoom-in-95 duration-250"
            />
          )}
        </div>

        {/* Right Nav Arrow */}
        {mediaMessages.length > 1 && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleNext();
            }}
            disabled={activeIndex === mediaMessages.length - 1}
            className={cn(
              "absolute right-4 z-20 size-11 rounded-full bg-black/40 hover:bg-black/75 border border-white/5 text-white flex items-center justify-center transition-all cursor-pointer hidden md:flex active:scale-95 disabled:opacity-0 disabled:pointer-events-none",
              activeIndex === mediaMessages.length - 1 && "opacity-0 pointer-events-none"
            )}
            title="Next"
          >
            <ChevronRight className="size-6" />
          </button>
        )}
      </div>

      {/* Bottom Filmstrip Carousel and Optional Caption */}
      <div 
        className="w-full z-10 flex flex-col items-center bg-gradient-to-t from-black/95 via-black/60 to-transparent pb-6 pt-4 px-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Caption */}
        {currentMsg.content && (
          <div className="max-w-xl w-full bg-black/40 border border-white/10 backdrop-blur-md px-5 py-3 rounded-2xl text-[13.5px] text-white/95 whitespace-pre-wrap leading-relaxed shadow-xl text-center select-text mb-4 animate-in slide-in-from-bottom-2 duration-250">
            {currentMsg.content}
          </div>
        )}

        {/* Filmstrip thumbnails navigation */}
        {mediaMessages.length > 1 && (
          <div className="flex items-center gap-2 max-w-full overflow-x-auto py-1 px-4 no-scrollbar">
            {mediaMessages.map((m, idx) => (
              <button
                key={m.id}
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  "size-12 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer relative bg-zinc-950 flex items-center justify-center",
                  idx === activeIndex
                    ? "border-[#2481cc] shadow-md shadow-[#2481cc]/30 scale-108 brightness-100"
                    : "border-white/10 brightness-60 hover:brightness-90"
                )}
              >
                {m.videoUrl ? (
                  <>
                    <video src={m.videoUrl} className="w-full h-full object-cover pointer-events-none" />
                    <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                      <Film className="size-4.5 text-white/80" />
                    </div>
                  </>
                ) : (
                  <img src={m.imageUrl} alt="preview" className="w-full h-full object-cover pointer-events-none" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

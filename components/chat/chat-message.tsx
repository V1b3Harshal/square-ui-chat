import { cn } from "@/lib/utils";
import { Logo } from "@/components/ui/logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DownloadIcon, EyeIcon } from "lucide-react";
import { useState } from "react";

interface Message {
  id: string;
  content: string;
  sender: "user" | "ai";
  timestamp: Date;
  imageUrl?: string;
}

interface ChatMessageProps {
  message: Message;
  isCovered?: boolean;
}

export function ChatMessage({ message, isCovered = false }: ChatMessageProps) {
  const [isRevealed, setIsRevealed] = useState(!isCovered);

  // Auto-update reveal state if isCovered prop changes (e.g. new message comes in)
  if (!isCovered && !isRevealed) {
    setIsRevealed(true);
  }

  const handlePointerDown = () => {
    if (isCovered) setIsRevealed(true);
  };

  const handlePointerUp = () => {
    if (isCovered) setIsRevealed(false);
  };
  return (
    <div
      className={cn(
        "flex gap-4 relative transition-all duration-300",
        message.sender === "user" ? "justify-end" : "justify-start",
        !isRevealed && "opacity-90"
      )}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onMouseEnter={() => { if (isCovered) setIsRevealed(true); }}
      onMouseLeave={() => { if (isCovered) setIsRevealed(false); }}
    >
      {message.sender === "ai" && (
        <div className="shrink-0 z-10">
          <div className="size-8 rounded-full bg-secondary flex items-center justify-center">
            <Logo className="size-6" />
          </div>
        </div>
      )}

      <div
        className={cn(
          "rounded-2xl px-4 py-3 max-w-[80%] relative overflow-hidden transition-all duration-300",
          message.sender === "user"
            ? "bg-primary text-primary-foreground"
            : "bg-secondary",
          !isRevealed && "blur-sm select-none"
        )}
      >
        {message.imageUrl && (
          <div className="mb-2 relative group">
            <img 
              src={message.imageUrl} 
              alt="attachment" 
              className="max-w-full rounded-lg max-h-60 object-contain bg-black/10" 
            />
            {isRevealed && (
              <a 
                href={message.imageUrl} 
                download
                target="_blank"
                rel="noreferrer"
                className="absolute bottom-2 right-2 p-1.5 bg-black/50 hover:bg-black/70 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <DownloadIcon className="size-4" />
              </a>
            )}
          </div>
        )}
        {message.content && (
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
        )}
      </div>

      {!isRevealed && (
        <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
          <div className="bg-background/80 backdrop-blur-md rounded-full px-3 py-1 flex items-center gap-2 text-xs font-medium border border-border shadow-sm">
            <EyeIcon className="size-3" /> View
          </div>
        </div>
      )}

      {message.sender === "user" && (
        <div className="shrink-0 z-10">
          <Avatar className="size-8">
            <AvatarImage src="/ln.png" alt="User" />
            <AvatarFallback>U</AvatarFallback>
          </Avatar>
        </div>
      )}
    </div>
  );
}


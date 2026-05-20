import {
  PaperclipIcon,
  CircleDashedIcon,
  SparklesIcon,
  ChevronDownIcon,
  CheckIcon,
  XIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Logo } from "@/components/ui/logo";
import { useRef } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const aiModels = [
  { id: "hprime-3", label: "Hprime AI 3.0", icon: SparklesIcon },
  { id: "hprime-turbo", label: "Hprime AI Turbo", icon: SparklesIcon },
  { id: "hprime-pro", label: "Hprime AI Pro", icon: SparklesIcon },
  { id: "hprime-ultra", label: "Hprime AI Ultra", icon: SparklesIcon },
];

interface ChatInputBoxProps {
  message: string;
  onMessageChange: (value: string) => void;
  onSend: () => void;
  selectedModel: string;
  onModelChange: (modelId: string) => void;
  showTools?: boolean;
  placeholder?: string;
  imageUrl?: string | null;
  onImageChange?: (url: string | null) => void;
  selectedMode: string;
  onModeChange: (mode: string) => void;
}

export function ChatInputBox({
  message,
  onMessageChange,
  onSend,
  selectedModel,
  onModelChange,
  showTools = true,
  placeholder = "Ask anything...",
  imageUrl,
  onImageChange,
  selectedMode,
  onModeChange,
}: ChatInputBoxProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (onImageChange) onImageChange(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="rounded-3xl border border-border/40 bg-background/55 dark:bg-[#1a1a1c]/60 backdrop-blur-md p-2 relative overflow-hidden flex flex-col shadow-[0_8px_32px_0_rgba(0,0,0,0.06)] dark:shadow-[0_8px_32px_0_rgba(0,0,0,0.22)]">
      {imageUrl && (
        <div className="px-3 pt-2 pb-1 relative">
          <div className="relative inline-block">
            <img src={imageUrl} alt="upload preview" className="h-16 rounded-md border border-border" />
            <button 
              onClick={() => onImageChange && onImageChange(null)}
              className="absolute -top-2 -right-2 bg-destructive text-white rounded-full p-0.5 shadow-md"
            >
              <XIcon className="size-3" />
            </button>
          </div>
        </div>
      )}
      <div className="flex gap-2">
        <div className="flex-1">
          <Textarea
            placeholder={placeholder}
            value={message}
            onChange={(e) => {
              onMessageChange(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
            }}
            className="min-h-[44px] max-h-[120px] resize-none border-0 bg-transparent px-3 py-2 text-base placeholder:text-muted-foreground/60 focus-visible:ring-0 focus-visible:ring-offset-0 overflow-y-auto"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (message.trim() || imageUrl) {
                  onSend();
                }
              }
            }}
            style={{ height: '44px' }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between px-2 pt-1 pb-1">
        <div className="flex items-center gap-2">
          <input 
            type="file" 
            accept="image/*" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
          />
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => fileInputRef.current?.click()}
            onMouseDown={(e) => e.preventDefault()}
            className="size-7 rounded-full border border-border/40 bg-transparent hover:bg-muted/50"
          >
            <PaperclipIcon className="size-4 text-muted-foreground" />
          </Button>
          {showTools && (
            <>
              <Button
                variant={selectedMode === "deep-search" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => onModeChange(selectedMode === "deep-search" ? "fast" : "deep-search")}
                onMouseDown={(e) => e.preventDefault()}
                className={cn("gap-1.5 h-7 rounded-full border border-border/40 px-3 transition-colors", 
                  selectedMode === "deep-search" ? "bg-accent/80" : "bg-transparent hover:bg-muted/50")}
              >
                <CircleDashedIcon className="size-4 text-muted-foreground" />
                <span className="hidden sm:inline text-xs text-muted-foreground/75 font-medium">
                  Deep Search
                </span>
              </Button>
              <Button
                variant={selectedMode === "think" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => onModeChange(selectedMode === "think" ? "fast" : "think")}
                onMouseDown={(e) => e.preventDefault()}
                className={cn("gap-1.5 h-7 rounded-full border border-border/40 px-3 transition-colors",
                  selectedMode === "think" ? "bg-purple-500/20 text-purple-600 dark:text-purple-400 border-purple-500/30" : "bg-transparent hover:bg-muted/50")}
              >
                <SparklesIcon className={cn("size-4", selectedMode === "think" ? "text-purple-500" : "text-muted-foreground")} />
                <span className={cn("hidden sm:inline text-xs font-medium", selectedMode === "think" ? "text-purple-600 dark:text-purple-400" : "text-muted-foreground/75")}>
                  Think
                </span>
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {showTools && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onMouseDown={(e) => e.preventDefault()}
                  className="gap-1.5 h-7 px-2 border border-border/40 rounded-full bg-transparent hover:bg-muted/50"
                >
                  <Logo className="size-5" />
                  <span className="hidden sm:inline text-xs text-muted-foreground font-medium">
                    {aiModels.find((m) => m.id === selectedModel)?.label}
                  </span>
                  <ChevronDownIcon className="size-3 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                {aiModels.map((model) => {
                  const ModelIcon = model.icon;
                  const isSelected = selectedModel === model.id;
                  return (
                    <DropdownMenuItem
                      key={model.id}
                      onClick={() => onModelChange(model.id)}
                      className="gap-2"
                    >
                      <ModelIcon className="size-4" />
                      <span className="flex-1 text-sm">{model.label}</span>
                      {isSelected && <CheckIcon className="size-4" />}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          <Button
            size="icon"
            onClick={() => {
              if (message.trim() || imageUrl) onSend();
            }}
            onMouseDown={(e) => e.preventDefault()}
            disabled={!message.trim() && !imageUrl}
            className="size-7.5 rounded-full shrink-0 bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-30 transition-opacity"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>
          </Button>
        </div>
      </div>
    </div>
  );
}


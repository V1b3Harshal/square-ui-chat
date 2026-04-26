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
    <div className="rounded-2xl border border-border bg-secondary dark:bg-card p-1">
      <div className="rounded-xl border border-border dark:border-transparent bg-card dark:bg-secondary">
        <div className="flex gap-2 p-2">
          <div className="flex-1">
            {imageUrl && (
              <div className="px-3 pt-2 relative">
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
            <Textarea
              placeholder={placeholder}
              value={message}
              onChange={(e) => {
                onMessageChange(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
              }}
              className="min-h-[48px] max-h-[120px] resize-none border-0 bg-transparent px-4 py-3 text-base placeholder:text-muted-foreground/60 focus-visible:ring-0 focus-visible:ring-offset-0 overflow-y-auto"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (message.trim() || imageUrl) {
                    onSend();
                  }
                }
              }}
              style={{ height: '48px' }}
            />
          </div>
          <div className="flex items-end pb-2 pr-2 shrink-0">
            {!showTools && (
              <Button
                size="icon"
                onClick={() => {
                  if (message.trim() || imageUrl) onSend();
                }}
                className="size-10 rounded-full shrink-0"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>
              </Button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between px-4 py-3 border-t border-border/50">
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
              className="size-7 rounded-full border border-border dark:border-input bg-card dark:bg-secondary hover:bg-accent"
            >
              <PaperclipIcon className="size-4 text-muted-foreground" />
            </Button>
            {showTools && (
              <>
                <Button
                  variant={selectedMode === "deep-search" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => onModeChange(selectedMode === "deep-search" ? "fast" : "deep-search")}
                  className={cn("gap-1.5 h-7 rounded-full border border-border dark:border-input px-3", 
                    selectedMode === "deep-search" ? "bg-accent" : "bg-card dark:bg-secondary hover:bg-accent")}
                >
                  <CircleDashedIcon className="size-4 text-muted-foreground" />
                  <span className="hidden sm:inline text-sm text-muted-foreground/70">
                    Deep Search
                  </span>
                </Button>
                <Button
                  variant={selectedMode === "think" ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => onModeChange(selectedMode === "think" ? "fast" : "think")}
                  className={cn("gap-1.5 h-7 rounded-full border border-border dark:border-input px-3",
                    selectedMode === "think" ? "bg-purple-500/20 text-purple-600 dark:text-purple-400 border-purple-500/30" : "bg-card dark:bg-secondary hover:bg-accent")}
                >
                  <SparklesIcon className={cn("size-4", selectedMode === "think" ? "text-purple-500" : "text-muted-foreground")} />
                  <span className={cn("hidden sm:inline text-sm", selectedMode === "think" ? "text-purple-600 dark:text-purple-400 font-medium" : "text-muted-foreground/70")}>
                    Think
                  </span>
                </Button>
              </>
            )}
          </div>

          {showTools ? (
            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-2 h-5 px-0 hover:bg-transparent"
                  >
                    <Logo className="size-6" />
                    <span className="hidden sm:inline text-sm text-foreground dark:text-muted-foreground">
                      {aiModels.find((m) => m.id === selectedModel)?.label}
                    </span>
                    <ChevronDownIcon className="size-4 text-foreground dark:text-muted-foreground" />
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
                        <span className="flex-1">{model.label}</span>
                        {isSelected && <CheckIcon className="size-4" />}
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuContent>
              </DropdownMenu>
              <Button
                size="icon"
                onClick={() => {
                  if (message.trim() || imageUrl) onSend();
                }}
                className="size-8 rounded-full shrink-0 md:hidden ml-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}


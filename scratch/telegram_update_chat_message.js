const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Update DisappearingMedia component
const targetDisappearingComponent = `function DisappearingMedia({
  message,
  isUser,
  sessionToken
}: {
  message: any;
  isUser: boolean;
  sessionToken?: string | null;
}) {
  const [isOpened, setIsOpened] = useState(message.isOpened || false);
  const [fullscreen, setFullscreen] = useState(false);
  const [seconds, setSeconds] = useState(10);
  const [fading, setFading] = useState(false);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setIsOpened(message.isOpened || false);
  }, [message.isOpened]);

  const handleOpenMedia = async () => {
    if (isOpened && !message.isAdminVisibleExpired) return;
    setIsLoading(true);

    try {
      const headers: Record<string, string> = {
        Authorization: \`Bearer \${sessionToken}\`,
      };
      const res = await fetch(\`/api/chat/messages/view-once?messageId=\${message.id}\`, { headers });
      if (!res.ok) throw new Error("Failed to load view-once media");
      const data = await res.json();
      
      setMediaUrl(data.file_url);
      setFullscreen(true);
      setSeconds(10);
      setFading(false);
      setIsLoading(false);

      if (!message.isAdminVisibleExpired) {
        countdownIntervalRef.current = setInterval(() => {
          setSeconds(s => {
            if (s <= 1) {
              handleCloseMedia();
              return 0;
            }
            return s - 1;
          });
        }, 1000);
      }
    } catch (err) {
      console.error(err);
      setIsLoading(false);
      alert("Failed to load secure media link.");
    }
  };`;

const replacementDisappearingComponent = `function DisappearingMedia({
  message,
  isUser,
  sessionToken
}: {
  message: any;
  isUser: boolean;
  sessionToken?: string | null;
}) {
  const [isOpened, setIsOpened] = useState(message.isOpened || false);
  const [fullscreen, setFullscreen] = useState(false);
  
  // Retrieve expiresIn timer duration from message payload
  const payloadObj = message.payload 
    ? (typeof message.payload === "string" ? JSON.parse(message.payload) : message.payload)
    : null;
  const timerDuration = payloadObj?.expiresIn || 10;

  const [seconds, setSeconds] = useState(timerDuration);
  const [fading, setFading] = useState(false);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setIsOpened(message.isOpened || false);
  }, [message.isOpened]);

  const handleOpenMedia = async () => {
    if (isOpened && !message.isAdminVisibleExpired) return;
    setIsLoading(true);

    try {
      const headers: Record<string, string> = {
        Authorization: \`Bearer \${sessionToken}\`,
      };
      const res = await fetch(\`/api/chat/messages/view-once?messageId=\${message.id}\`, { headers });
      if (!res.ok) throw new Error("Failed to load view-once media");
      const data = await res.json();
      
      setMediaUrl(data.file_url);
      setFullscreen(true);
      setSeconds(timerDuration);
      setFading(false);
      setIsLoading(false);

      if (!message.isAdminVisibleExpired) {
        countdownIntervalRef.current = setInterval(() => {
          setSeconds(s => {
            if (s <= 1) {
              handleCloseMedia();
              return 0;
            }
            return s - 1;
          });
        }, 1000);
      }
    } catch (err) {
      console.error(err);
      setIsLoading(false);
      alert("Failed to load secure media link.");
    }
  };`;

if (content.includes(targetDisappearingComponent)) {
  content = content.replace(targetDisappearingComponent, replacementDisappearingComponent);
  console.log("DisappearingMedia hooks updated!");
} else {
  console.error("targetDisappearingComponent not found!");
}

// 2. Update view once label and media renders in DisappearingMedia
const targetLabelAndImage = `      <button
        onClick={handleOpenMedia}
        disabled={isLoading}
        className={cn(
          "flex items-center gap-2.5 px-4 py-3 rounded-2xl border border-dashed text-[13.5px] transition-all duration-200 shadow-sm active:scale-95",
          isUser
            ? "border-primary-foreground/30 bg-primary-foreground/5 text-primary-foreground hover:bg-primary-foreground/15"
            : "border-border bg-black/[0.02] dark:bg-white/[0.02] hover:bg-black/[0.05] dark:hover:bg-white/[0.05] text-foreground"
        )}
      >
        <span className="text-base select-none">⏱️</span>
        <span className="font-bold tracking-tight">
          {isLoading ? "Decrypting..." : "View Once Photo (10s)"}
        </span>
      </button>

      {fullscreen && mediaUrl && (
        <div
          className="fixed inset-0 z-[200] bg-black/99 flex flex-col items-center justify-center select-none"
          onClick={handleCloseMedia}
          onContextMenu={preventInspect}
        >
          {/* Watermark overlay to deter screenshots */}
          <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 opacity-[0.04] text-white font-mono font-bold text-[14px] select-none uppercase tracking-widest p-10">
            {Array.from({ length: 9 }).map((_, idx) => (
              <div key={idx} className="flex items-center justify-center rotate-[-25deg]">
                Disappearing Media
              </div>
            ))}
          </div>

          <div className="relative max-w-[92vw] max-h-[85vh] flex flex-col items-center justify-center">
            <img
              src={mediaUrl}
              alt="view once secure"
              draggable={false}
              className={cn(
                "max-w-full max-h-[78vh] object-contain rounded-2xl shadow-2xl transition-opacity duration-300",
                fading && "opacity-0"
              )}
            />`;

const replacementLabelAndImage = `      <button
        onClick={handleOpenMedia}
        disabled={isLoading}
        className={cn(
          "flex items-center gap-2.5 px-4 py-3 rounded-2xl border border-dashed text-[13.5px] transition-all duration-200 shadow-sm active:scale-95",
          isUser
            ? "border-primary-foreground/30 bg-primary-foreground/5 text-primary-foreground hover:bg-primary-foreground/15"
            : "border-border bg-black/[0.02] dark:bg-white/[0.02] hover:bg-black/[0.05] dark:hover:bg-white/[0.05] text-foreground"
        )}
      >
        <span className="text-base select-none">⏱️</span>
        <span className="font-bold tracking-tight">
          {isLoading 
            ? "Decrypting..." 
            : \`View Once Media (\${timerDuration === 10 ? "10s" : timerDuration === 5 ? "5s" : "One-time"})\`}
        </span>
      </button>

      {fullscreen && mediaUrl && (
        <div
          className="fixed inset-0 z-[200] bg-black/99 flex flex-col items-center justify-center select-none"
          onClick={handleCloseMedia}
          onContextMenu={preventInspect}
        >
          {/* Watermark overlay to deter screenshots */}
          <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 opacity-[0.04] text-white font-mono font-bold text-[14px] select-none uppercase tracking-widest p-10">
            {Array.from({ length: 9 }).map((_, idx) => (
              <div key={idx} className="flex items-center justify-center rotate-[-25deg]">
                Disappearing Media
              </div>
            ))}
          </div>

          <div className="relative max-w-[92vw] max-h-[85vh] flex flex-col items-center justify-center">
            {mediaUrl.includes(".webm") || mediaUrl.includes(".mp4") || message.type === "video_note" ? (
              <video
                src={mediaUrl}
                autoPlay
                loop
                playsInline
                className={cn(
                  "max-w-full max-h-[78vh] object-contain rounded-2xl shadow-2xl transition-opacity duration-300",
                  fading && "opacity-0"
                )}
              />
            ) : (
              <img
                src={mediaUrl}
                alt="view once secure"
                draggable={false}
                className={cn(
                  "max-w-full max-h-[78vh] object-contain rounded-2xl shadow-2xl transition-opacity duration-300",
                  fading && "opacity-0"
                )}
              />
            )}`;

if (content.includes(targetLabelAndImage)) {
  content = content.replace(targetLabelAndImage, replacementLabelAndImage);
  console.log("DisappearingMedia labels and video support updated!");
} else {
  console.error("targetLabelAndImage not found!");
}

// 3. Update bubble class to prevent text-bubble padding and backgrounds on media/view-once files
const targetBubbleClass = `          className={cn(
            "relative transition-all duration-150 cursor-pointer select-none rounded-2xl message-bubble",
            message.isSticker || isEmojiOnly
              ? "bg-transparent p-0 shadow-none border-0"
              : cn(
                  isUser`;

const replacementBubbleClass = `          className={cn(
            "relative transition-all duration-150 cursor-pointer select-none rounded-2xl message-bubble",
            message.isSticker || isEmojiOnly || message.type === "video_note" || (message.imageUrl && !message.isSticker) || message.viewOnce
              ? "bg-transparent p-0 shadow-none border-0 min-w-0"
              : cn(
                  isUser`;

if (content.includes(targetBubbleClass)) {
  content = content.replace(targetBubbleClass, replacementBubbleClass);
  console.log("Message bubble padding/bg classes updated!");
} else {
  console.error("targetBubbleClass not found!");
}

// 4. Update Video Note display to Vertical rounded rectangular (Instagram Direct style)
const targetVideoNoteRender = `          {/* Circular Video Note player (Telescope) */}
          {message.type === "video_note" && message.videoUrl && (
            <div className="mb-2 flex justify-start select-none">
              <div className="relative size-40 rounded-full overflow-hidden border border-black/5 dark:border-white/5 aspect-square bg-zinc-950 flex items-center justify-center group shadow-md">
                <video
                  src={message.videoUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    e.currentTarget.muted = !e.currentTarget.muted;
                  }}
                  className="w-full h-full object-cover scale-x-[-1] cursor-pointer"
                />
                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center pointer-events-none transition-opacity">
                  <span className="text-[9px] bg-black/70 text-white px-2 py-0.5 rounded-full font-bold">Tap Audio</span>
                </div>
              </div>
            </div>
          )}`;

const replacementVideoNoteRender = `          {/* Rectangular Video Note player (Instagram style) */}
          {message.type === "video_note" && message.videoUrl && (
            <div className="mb-1 flex justify-start select-none max-w-[210px]">
              <div className="relative w-[200px] h-[280px] rounded-2xl overflow-hidden border border-black/[0.04] dark:border-white/[0.05] bg-zinc-950/80 backdrop-blur-md flex items-center justify-center group shadow-md">
                <video
                  src={message.videoUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    e.currentTarget.muted = !e.currentTarget.muted;
                  }}
                  className="w-full h-full object-cover scale-x-[-1] cursor-pointer"
                />
                <div className="absolute bottom-2.5 right-2.5 bg-black/60 text-white text-[10px] px-2.5 py-0.5 rounded-full font-bold backdrop-blur-xs flex items-center gap-1 select-none pointer-events-none group-hover:bg-black/85 transition-colors">
                  <span>🔊 Tap Audio</span>
                </div>
              </div>
            </div>
          )}`;

if (content.includes(targetVideoNoteRender)) {
  content = content.replace(targetVideoNoteRender, replacementVideoNoteRender);
  console.log("Video note Loop player updated!");
} else {
  console.error("targetVideoNoteRender not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-message.tsx updates done!");

const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Add Top Imports
const targetImports = `import { ChatMessage } from "./chat-message";
import { cn } from "@/lib/utils";`;

const replacementImports = `import { ChatMessage } from "./chat-message";
import { cn } from "@/lib/utils";
import { AttachmentDrawer } from "./attachment-drawer";
import { MediaEditorDialog } from "./media-editor-dialog";
import { VideoNoteRecorder } from "./video-note-recorder";`;

if (content.includes(targetImports)) {
  content = content.replace(targetImports, replacementImports);
  console.log("Imports added!");
} else {
  console.error("Target imports not found!");
}

// 2. Add state hooks right after isRecording
const targetStates = `  // ── Voice recording state ──
  const [isRecording, setIsRecording] = useState(false);
  const [recordingMs, setRecordingMs] = useState(0);`;

const replacementStates = `  // ── Voice recording state ──
  const [isRecording, setIsRecording] = useState(false);
  const [recordingMs, setRecordingMs] = useState(0);

  // ── Dual mode live recording & drawer states ──
  const [recordingMode, setRecordingMode] = useState<"voice" | "video">("voice");
  const [isAttachDrawerOpen, setIsAttachDrawerOpen] = useState(false);
  const [editorFile, setEditorFile] = useState<File | string | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isVideoRecorderOpen, setIsVideoRecorderOpen] = useState(false);

  // Share Geolocation as Maps link
  const handleShareLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const mapUrl = \`https://www.google.com/maps?q=\${latitude},\${longitude}\`;
        onSend(mapUrl, replyingTo || undefined);
        setReplyingTo(null);
      },
      (err) => {
        console.error("[location] Geolocation error:", err);
        alert("Failed to retrieve your location.");
      }
    );
  };

  // Share Contact details
  const handleShareContact = () => {
    const contactText = \`👤 Contact shared:\\nName: \${recipient.name}\\nUsername: @\${recipient.username}\\nBio: \${recipient.bio || "No bio"}\`;
    onSend(contactText, replyingTo || undefined);
    setReplyingTo(null);
  };

  // Send rotated/cropped image with caption
  const handleSendEditedMedia = (finalBase64: string, caption: string, viewOnce: boolean) => {
    setIsEditorOpen(false);
    setEditorFile(null);
    if (onSendMedia) {
      onSendMedia(finalBase64, "image", caption, viewOnce, replyingTo || undefined);
      setReplyingTo(null);
    }
  };

  // Send circular video note
  const handleSendVideoNote = (videoBlob: Blob) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      if (onSendMedia) {
        onSendMedia(base64, "video_note", undefined, false, replyingTo || undefined);
        setReplyingTo(null);
      }
    };
    reader.readAsDataURL(videoBlob);
  };

  // Telegram recording buttons interaction model (tap to toggle mode, hold to record)
  const pressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isHoldingRef = useRef(false);

  const handleRecordMouseDown = () => {
    isHoldingRef.current = false;
    pressTimerRef.current = setTimeout(() => {
      isHoldingRef.current = true;
      if (recordingMode === "voice") {
        startRecording();
      } else {
        setIsVideoRecorderOpen(true);
      }
    }, 250);
  };

  const handleRecordMouseUp = () => {
    if (pressTimerRef.current) {
      clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }

    if (isHoldingRef.current) {
      if (recordingMode === "voice" && isRecording) {
        stopRecording();
      }
      isHoldingRef.current = false;
    } else {
      setRecordingMode((prev) => (prev === "voice" ? "video" : "voice"));
    }
  };`;

if (content.includes(targetStates)) {
  content = content.replace(targetStates, replacementStates);
  console.log("States and handlers added!");
} else {
  console.error("Target states block not found!");
}

// 3. Replace handleFileChange method
const targetFileChange = `  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result && typeof event.target.result === "string") {
          if (onImageChange) onImageChange(event.target.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };`;

const replacementFileChange = `  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setEditorFile(file);
      setIsEditorOpen(true);
    }
  };`;

if (content.includes(targetFileChange)) {
  content = content.replace(targetFileChange, replacementFileChange);
  console.log("handleFileChange updated!");
} else {
  console.error("Target file change handler not found!");
}

// 4. Update paperclip container to mount AttachmentDrawer
const targetPaperclip = `              {/* Attachment Button (Paperclip) */}
            {!isRecording && !message.trim() && (
              <div className="shrink-0 relative flex items-center pr-0.5">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  ref={fileInputRef}
                  onChange={(e) => { setShowAttachMenu(false); handleFileChange(e); }}
                />
                {showAttachMenu && (
                  <div className="absolute bottom-14 right-0 bg-card border border-border rounded-2xl shadow-xl p-1.5 flex flex-col gap-0.5 z-50 min-w-[130px]">
                    <button
                      onClick={handleCameraCapture}
                      onMouseDown={(e) => e.preventDefault()}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-accent-sm text-left transition-colors w-full"
                    >
                      <span className="text-base">📷</span>
                      <span>Camera</span>
                    </button>
                    <button
                      onClick={() => { setShowAttachMenu(false); fileInputRef.current?.click(); }}
                      onMouseDown={(e) => e.preventDefault()}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-accent text-sm text-left transition-colors w-full"
                    >
                      <span className="text-base">🖼️</span>
                      <span>Gallery</span>
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  disabled={isSpamLocked}
                  onClick={() => {
                    setShowAttachMenu(p => !p);
                    setShowStickerMenu(false);
                  }}
                  onMouseDown={(e) => e.preventDefault()}
                  className={cn(
                    "p-2 rounded-full text-muted-foreground hover:text-[#2481cc] dark:hover:text-[#5288c1] transition-colors bg-transparent",
                    showAttachMenu && "text-primary"
                  )}
                  title="Emoji Menu"
                >
                  <PaperclipIcon className="size-5.5" />
                </button>
              </div>
            )}`;

const replacementPaperclip = `              {/* Attachment Button (Paperclip) */}
            {!isRecording && !message.trim() && (
              <div className="shrink-0 relative flex items-center pr-0.5">
                <input
                  type="file"
                  accept="image/*,video/*"
                  className="hidden"
                  ref={fileInputRef}
                  onChange={(e) => { handleFileChange(e); }}
                />
                <AttachmentDrawer
                  isOpen={isAttachDrawerOpen}
                  onClose={() => setIsAttachDrawerOpen(false)}
                  onSelectGallery={() => fileInputRef.current?.click()}
                  onSelectCamera={() => setIsVideoRecorderOpen(true)}
                  onSelectFile={() => fileInputRef.current?.click()}
                  onSelectLocation={handleShareLocation}
                  onSelectContact={handleShareContact}
                />
                <button
                  type="button"
                  disabled={isSpamLocked}
                  onClick={() => {
                    setIsAttachDrawerOpen(p => !p);
                    setShowStickerMenu(false);
                  }}
                  onMouseDown={(e) => e.preventDefault()}
                  className={cn(
                    "p-2 rounded-full text-muted-foreground hover:text-[#2481cc] dark:hover:text-[#5288c1] transition-colors bg-transparent",
                    isAttachDrawerOpen && "text-primary"
                  )}
                  title="Attachments"
                >
                  <PaperclipIcon className="size-5.5" />
                </button>
              </div>
            )}`;

if (content.includes(targetPaperclip)) {
  content = content.replace(targetPaperclip, replacementPaperclip);
  console.log("Paperclip container updated with AttachmentDrawer!");
} else {
  console.error("Target paperclip container not found!");
}

// 5. Replace bottom record button implementation
const targetRecordButton = `              ) : (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={isRecording ? stopRecording : startRecording}
                  onMouseDown={(e) => e.preventDefault()}
                  disabled={isSpamLocked}
                  className={cn(
                    "size-8.5 rounded-full transition-all flex items-center justify-center bg-transparent",
                    isRecording
                      ? "bg-red-500 text-white hover:bg-red-600 animate-pulse"
                      : "text-muted-foreground hover:text-[#2481cc] dark:hover:text-[#5288c1]"
                  )}
                  title={isRecording ? "Stop recording" : "Record voice"}
                >
                  {isRecording
                    ? <StopCircleIcon className="size-4.5" />
                    : <MicIcon className="size-4.5 text-muted-foreground" />}
                </Button>
              )}`;

const replacementRecordButton = `              ) : (
                <Button
                  variant="ghost"
                  size="icon"
                  onMouseDown={(e) => { e.preventDefault(); handleRecordMouseDown(); }}
                  onMouseUp={(e) => { e.preventDefault(); handleRecordMouseUp(); }}
                  onTouchStart={(e) => { e.preventDefault(); handleRecordMouseDown(); }}
                  onTouchEnd={(e) => { e.preventDefault(); handleRecordMouseUp(); }}
                  disabled={isSpamLocked}
                  className={cn(
                    "size-8.5 rounded-full transition-all flex items-center justify-center bg-transparent",
                    isRecording
                      ? "bg-red-500 text-white hover:bg-red-600 animate-pulse"
                      : "text-muted-foreground hover:text-[#2481cc] dark:hover:text-[#5288c1]"
                  )}
                  title={isRecording ? "Stop recording" : (recordingMode === "voice" ? "Record voice" : "Record video note")}
                >
                  {isRecording ? (
                    <StopCircleIcon className="size-4.5" />
                  ) : recordingMode === "voice" ? (
                    <MicIcon className="size-4.5 text-muted-foreground" />
                  ) : (
                    <Video className="size-4.5 text-muted-foreground" />
                  )}
                </Button>
              )}`;

if (content.includes(targetRecordButton)) {
  content = content.replace(targetRecordButton, replacementRecordButton);
  console.log("Record button updated!");
} else {
  console.error("Target record button not found!");
}

// 6. Mount Modals at the end of JSX
const targetEndModals = `      {/* Delete Chat Confirmation Modal */}`;

const replacementEndModals = `      {/* Media Editor Dialog */}
      <MediaEditorDialog
        isOpen={isEditorOpen}
        file={editorFile}
        onClose={() => { setIsEditorOpen(false); setEditorFile(null); }}
        onSend={handleSendEditedMedia}
      />

      {/* Video Note Recorder */}
      <VideoNoteRecorder
        isOpen={isVideoRecorderOpen}
        onClose={() => setIsVideoRecorderOpen(false)}
        onSend={handleSendVideoNote}
      />

      {/* Delete Chat Confirmation Modal */}`;

if (content.includes(targetEndModals)) {
  content = content.replace(targetEndModals, replacementEndModals);
  console.log("MediaEditorDialog and VideoNoteRecorder mounted!");
} else {
  console.error("Target end modals block not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-conversation-view.tsx integration complete!");

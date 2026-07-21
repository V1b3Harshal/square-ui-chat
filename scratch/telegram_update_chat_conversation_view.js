const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Replace ChatConversationViewProps signatures
const targetProps = `  onSendSticker?: (fileId: string, rawUrl: string, replyTo?: ReplyTo) => void;
  onVoiceSend?: (audioBase64: string, mimeType: string, replyTo?: ReplyTo) => void;
  onSendMedia?: (base64Data: string, type: "image" | "video_note", caption?: string, viewOnce?: boolean, replyTo?: ReplyTo) => void;`;

const replacementProps = `  onSendSticker?: (fileId: string, rawUrl: string, replyTo?: ReplyTo) => void;
  onVoiceSend?: (audioBase64: string, mimeType: string, replyTo?: ReplyTo, viewOnce?: boolean, expiresIn?: number) => void;
  onSendMedia?: (base64Data: string, type: "image" | "video_note", caption?: string, viewOnce?: boolean, replyTo?: ReplyTo, expiresIn?: number) => void;`;

if (content.includes(targetProps)) {
  content = content.replace(targetProps, replacementProps);
  console.log("Props signatures updated!");
} else {
  console.error("targetProps not found!");
}

// 2. Replace states & helpers for video / voice recorders
const targetRecordingCode = `  // ── Voice recording state ──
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
    setIsAttachDrawerOpen(false);
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const mapsLink = \`https://www.google.com/maps?q=\${latitude},\${longitude}\`;
        onSend(\`📍 Shared Location: \${mapsLink}\`);
      },
      () => {
        alert("Unable to retrieve your location.");
      }
    );
  };

  // Share user's own profile info as contact card
  const handleShareContact = () => {
    setIsAttachDrawerOpen(false);
    if (currentUser) {
      const contactText = \`👤 Contact Info:\\nName: \${currentUser.username}\\nRole: \${currentUser.role || "user"}\`;
      onSend(contactText);
    }
  };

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
  };
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const shouldCancelVoiceRef = useRef(false);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/ogg;codecs=opus";
      const mr = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      shouldCancelVoiceRef.current = false;
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        if (shouldCancelVoiceRef.current) {
          shouldCancelVoiceRef.current = false;
          return;
        }
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const reader = new FileReader();
        reader.onload = () => {
          const b64 = (reader.result as string).split(",")[1];
          if (b64 && onVoiceSend) onVoiceSend(b64, mimeType, replyingTo || undefined);
          setReplyingTo(null);
        };
        reader.readAsDataURL(blob);
      };
      mr.start(100);
      mediaRecorderRef.current = mr;
      setIsRecording(true);
      setRecordingMs(0);
      recordTimerRef.current = setInterval(() => setRecordingMs(p => p + 100), 100);
    } catch {
      alert("Microphone permission denied.");
    }
  }, [onVoiceSend, replyingTo]);

  const stopRecording = useCallback(() => {
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;
    setIsRecording(false);
    if (recordTimerRef.current) clearInterval(recordTimerRef.current);
  }, []);

  const cancelRecording = useCallback(() => {
    shouldCancelVoiceRef.current = true;
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;
    setIsRecording(false);
    if (recordTimerRef.current) clearInterval(recordTimerRef.current);
  }, []);`;

const replacementRecordingCode = `  // ── Voice recording state ──
  const [isRecording, setIsRecording] = useState(false);
  const [recordingMs, setRecordingMs] = useState(0);

  // ── Audio Preview States ──
  const [recordingBlob, setRecordingBlob] = useState<Blob | null>(null);
  const [recordingMimeType, setRecordingMimeType] = useState<string>("");
  const [recordingAudioUrl, setRecordingAudioUrl] = useState<string | null>(null);
  const [isRecordLocked, setIsRecordLocked] = useState(false);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [voiceExpirationMode, setVoiceExpirationMode] = useState<"normal" | "view_once" | "5s" | "10s">("normal");
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);

  // ── Dual mode live recording & drawer states ──
  const [recordingMode, setRecordingMode] = useState<"voice" | "video">("voice");
  const [isAttachDrawerOpen, setIsAttachDrawerOpen] = useState(false);
  const [editorFile, setEditorFile] = useState<File | string | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isVideoRecorderOpen, setIsVideoRecorderOpen] = useState(false);

  // Share Geolocation as Maps link
  const handleShareLocation = () => {
    setIsAttachDrawerOpen(false);
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const mapsLink = \`https://www.google.com/maps?q=\${latitude},\${longitude}\`;
        onSend(\`📍 Shared Location: \${mapsLink}\`);
      },
      () => {
        alert("Unable to retrieve your location.");
      }
    );
  };

  // Share user's own profile info as contact card
  const handleShareContact = () => {
    setIsAttachDrawerOpen(false);
    if (currentUser) {
      const contactText = \`👤 Contact Info:\\nName: \${currentUser.username}\\nRole: \${currentUser.role || "user"}\`;
      onSend(contactText);
    }
  };

  // Send edited image/video with caption & optional custom timer
  const handleSendEditedMedia = (finalBase64: string, caption: string, viewOnce: boolean, expiresIn?: number) => {
    setIsEditorOpen(false);
    setEditorFile(null);
    if (onSendMedia) {
      onSendMedia(finalBase64, isEditorFile ? "video_note" : "image", caption, viewOnce, replyingTo || undefined, expiresIn);
      setReplyingTo(null);
    }
  };

  // Send video note with optional custom timer
  const handleSendVideoNote = (videoBlob: Blob, viewOnce: boolean, expiresIn?: number) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      if (onSendMedia) {
        onSendMedia(base64, "video_note", undefined, viewOnce, replyingTo || undefined, expiresIn);
        setReplyingTo(null);
      }
    };
    reader.readAsDataURL(videoBlob);
  };

  // Audio Preview control helpers
  const handleTogglePreviewPlay = () => {
    if (!audioPreviewRef.current) return;
    if (isPlayingPreview) {
      audioPreviewRef.current.pause();
      setIsPlayingPreview(false);
    } else {
      audioPreviewRef.current.play();
      setIsPlayingPreview(true);
    }
  };

  const handleSendVoiceNote = () => {
    if (!recordingBlob || !onVoiceSend) return;
    const viewOnce = voiceExpirationMode !== "normal";
    let expiresIn: number | undefined = undefined;
    if (voiceExpirationMode === "5s") expiresIn = 5;
    else if (voiceExpirationMode === "10s") expiresIn = 10;

    const reader = new FileReader();
    reader.onload = () => {
      const b64 = (reader.result as string).split(",")[1];
      if (b64) {
        onVoiceSend(b64, recordingMimeType, replyingTo || undefined, viewOnce, expiresIn);
      }
      setReplyingTo(null);
      handleDiscardVoiceNote();
    };
    reader.readAsDataURL(recordingBlob);
  };

  const handleDiscardVoiceNote = () => {
    if (recordingAudioUrl) {
      URL.revokeObjectURL(recordingAudioUrl);
    }
    setRecordingBlob(null);
    setRecordingAudioUrl(null);
    setIsPlayingPreview(false);
    setVoiceExpirationMode("normal");
  };

  const isEditorFile = editorFile instanceof File
    ? editorFile.type.startsWith("video/")
    : typeof editorFile === "string"
      ? editorFile.startsWith("data:video/") || editorFile.includes(".mp4") || editorFile.includes(".webm")
      : false;

  // Recording gesture controls (drag up to lock, release to preview)
  const pressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isHoldingRef = useRef(false);
  const startYRef = useRef<number | null>(null);

  const handleRecordMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    isHoldingRef.current = false;
    const clientY = "touches" in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    startYRef.current = clientY;

    pressTimerRef.current = setTimeout(() => {
      isHoldingRef.current = true;
      if (recordingMode === "voice") {
        startRecording();
      } else {
        setIsVideoRecorderOpen(true);
      }
    }, 250);
  };

  const handleRecordMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isHoldingRef.current || !isRecording || isRecordLocked) return;
    const clientY = "touches" in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    if (startYRef.current !== null && startYRef.current - clientY > 50) {
      // Slid up by more than 50px -> Lock!
      setIsRecordLocked(true);
      if (navigator.vibrate) navigator.vibrate(20);
    }
  };

  const handleRecordMouseUp = () => {
    if (pressTimerRef.current) {
      clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
    startYRef.current = null;

    if (!isHoldingRef.current) {
      // Tap to toggle mode between voice / video_note
      setRecordingMode((prev) => (prev === "voice" ? "video" : "voice"));
    } else {
      if (recordingMode === "voice" && !isRecordLocked) {
        stopRecording();
      }
    }
  };

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const shouldCancelVoiceRef = useRef(false);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/ogg;codecs=opus";
      const mr = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      shouldCancelVoiceRef.current = false;
      setIsRecordLocked(false);
      handleDiscardVoiceNote(); // Clean up previous
      
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        if (shouldCancelVoiceRef.current) {
          shouldCancelVoiceRef.current = false;
          return;
        }
        const blob = new Blob(chunksRef.current, { type: mimeType });
        setRecordingBlob(blob);
        setRecordingMimeType(mimeType);
        setRecordingAudioUrl(URL.createObjectURL(blob));
      };

      mr.start(100);
      mediaRecorderRef.current = mr;
      setIsRecording(true);
      setRecordingMs(0);

      // 60-second voice note limit to save CDN bandwidth
      recordTimerRef.current = setInterval(() => {
        setRecordingMs((p) => {
          if (p >= 59900) {
            mr.stop();
            if (recordTimerRef.current) clearInterval(recordTimerRef.current);
            setIsRecording(false);
            return 60000;
          }
          return p + 100;
        });
      }, 100);
    } catch {
      alert("Microphone permission denied.");
    }
  }, [onVoiceSend, replyingTo]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    mediaRecorderRef.current = null;
    setIsRecording(false);
    setIsRecordLocked(false);
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
  }, []);

  const cancelRecording = useCallback(() => {
    shouldCancelVoiceRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    mediaRecorderRef.current = null;
    setIsRecording(false);
    setIsRecordLocked(false);
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    setRecordingMs(0);
  }, []);`;

if (content.includes(targetRecordingCode)) {
  content = content.replace(targetRecordingCode, replacementRecordingCode);
  console.log("Recording state, functions, and gesture handlers updated!");
} else {
  console.error("targetRecordingCode not found!");
}

// 3. Replace the Bottom Horizontal Row controls JSX (textarea + preview + recording bar)
const targetBottomRow = `          {/* Bottom Horizontal Row controls */}
          <div className="flex items-end w-full min-h-[36px] pb-0.5">

              {/* Sticker Picker Button (Sticker/Keyboard toggle) */}
              {!isRecording && (
                <button
                  type="button"
                  disabled={isSpamLocked}
                  onClick={() => {
                    if (navigator.vibrate) navigator.vibrate(15);
                    if (showStickerMenu) {
                      textareaRef.current?.focus();
                      setTimeout(() => {
                        setShowStickerMenu(false);
                      }, 100);
                    } else {
                      textareaRef.current?.blur();
                      setShowStickerMenu(true);
                    }
                    setShowAttachMenu(false);
                  }}
                  className={cn(
                    "p-2 rounded-full shrink-0 text-muted-foreground hover:text-[#2481cc] dark:hover:text-[#5288c1] transition-colors bg-transparent",
                    showStickerMenu && "text-primary"
                  )}
                  title={showStickerMenu ? "Show Keyboard" : (onSendSticker ? "Sticker Menu" : "Emoji Menu")}
                >
                  {showStickerMenu ? (
                    <Keyboard className="size-5.5" />
                  ) : onSendSticker ? (
                    <Sticker className="size-5.5" />
                  ) : (
                    <Smile className="size-5.5" />
                  )}
                </button>
              )}

              {/* Active Center Panel (Conditional Flat Layout to prevent DOM bloat) */}
              {isRecording ? (
                <div className="flex-1 flex items-center px-1 animate-in fade-in duration-150">
                  {/* Cancel Recording (Trash) */}
                  <button
                    type="button"
                    onClick={cancelRecording}
                    onMouseDown={(e) => e.preventDefault()}
                    className="p-1 hover:text-destructive text-muted-foreground transition-colors bg-transparent mr-2 shrink-0"
                    title="Cancel recording"
                  >
                    <Trash2 className="size-4.5" />
                  </button>

                  {/* Recording pulse and info */}
                  <span className="inline-block size-2 rounded-full bg-red-500 animate-pulse mr-2 shrink-0" />
                  <span className="text-xs font-semibold text-red-500 uppercase tracking-wider mr-2 shrink-0 animate-pulse">Rec</span>
                  <span className="text-[13px] text-muted-foreground flex-1 truncate">Recording voice note…</span>
                  <span className="text-sm tabular-nums text-red-500 font-bold mr-2 shrink-0">
                    {\`\${Math.floor(recordingMs / 60000)}:\${String(Math.floor((recordingMs % 60000) / 1000)).padStart(2, "0")}\`}
                  </span>
                </div>
              ) : (
                <div className="flex-1 flex flex-col min-w-0">
                  {imageUrl && (
                    <div className="px-2 pt-2 pb-1 relative">
                      <div className="relative inline-block">
                        <img src={imageUrl} alt="upload preview" className="h-14 rounded-md border border-border" />
                        <button
                          onClick={() => {
                            if (onImageChange) onImageChange(null);
                            setTimeout(() => textareaRef.current?.focus(), 50);
                          }}
                          onMouseDown={(e) => e.preventDefault()}
                          className="absolute -top-1.5 -right-1.5 bg-destructive text-white rounded-full p-0.5 shadow-md"
                        >
                          <XIcon className="size-3" />
                        </button>
                      </div>
                    </div>
                  )}
                  <textarea
                    ref={textareaRef}
                    rows={1}
                    placeholder={isSpamLocked ? "⚠️ Sending disabled. Stop spamming!" : "Message"}
                    value={message}
                    disabled={isSpamLocked}
                    onFocus={() => {
                      setShowStickerMenu(false);
                    }}
                    onChange={(e) => {
                      onMessageChange(e.target.value);
                      saveDraft(e.target.value);
                      if (showStickerMenu) setShowStickerMenu(false);
                    }}
                    className="min-h-[36px] max-h-[120px] resize-none border-0 bg-transparent px-2.5 py-1.5 text-[15px] placeholder:text-muted-foreground/45 focus-visible:ring-0 focus-visible:ring-offset-0 focus:outline-none focus:ring-0 w-full overflow-y-auto no-scrollbar"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    onPaste={(e) => {
                      const items = e.clipboardData?.items;
                      if (items) {
                        for (let i = 0; i < items.length; i++) {
                          if (items[i].type.indexOf("image") !== -1) {
                            const file = items[i].getAsFile();
                            if (file) {
                              e.preventDefault();
                              const reader = new FileReader();
                              reader.onload = (event) => {
                                if (event.target?.result && typeof event.target.result === "string") {
                                  if (onSendSticker) {
                                    onSendSticker("emoji_kitchen", event.target.result, replyingTo || undefined);
                                  }
                                }
                              };
                              reader.readAsDataURL(file);
                            }
                          }
                        }
                      }
                    }}
                  />
                </div>
              )}

              {/* Attachment Button (Paperclip) */}
            {!isRecording && !message.trim() && (
              <div className="shrink-0 relative flex items-center pr-0.5">
                <input
                  type="file"
                  accept="image/*,video/*"
                  className="hidden"
                  ref={fileInputRef}
                  onChange={(e) => { handleFileChange(e); }}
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
                  title="Attach file"
                >
                  <PaperclipIcon className="size-5" />
                </button>
              </div>
            )}

            {/* Integrated Send/Mic Button (Inside the bottom row of the pill!) */}
            <div className="shrink-0 pl-1 pr-1.5 flex items-end pb-1.5">
              {message.trim() || imageUrl || !onVoiceSend ? (
                <Button
                  size="icon"
                  onClick={handleSend}
                  onMouseDown={(e) => e.preventDefault()}
                  disabled={isSpamLocked || (!message.trim() && !imageUrl)}
                  className="size-8.5 rounded-full bg-[#2481cc] hover:bg-[#2072b4] dark:bg-[#2b5278] dark:hover:bg-[#244263] text-white transition-all hover:scale-105 active:scale-95 disabled:opacity-50 flex items-center justify-center border-0"
                  title="Send message"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>
                </Button>
              ) : (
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
              )}
            </div>`;

const replacementBottomRow = `          {/* Bottom Horizontal Row controls */}
          <div className="flex items-end w-full min-h-[36px] pb-0.5"
               onMouseMove={handleRecordMouseMove}
               onTouchMove={handleRecordMouseMove}>

              {/* Sticker Picker Button (Sticker/Keyboard toggle) */}
              {!isRecording && !recordingAudioUrl && (
                <button
                  type="button"
                  disabled={isSpamLocked}
                  onClick={() => {
                    if (navigator.vibrate) navigator.vibrate(15);
                    if (showStickerMenu) {
                      textareaRef.current?.focus();
                      setTimeout(() => {
                        setShowStickerMenu(false);
                      }, 100);
                    } else {
                      textareaRef.current?.blur();
                      setShowStickerMenu(true);
                    }
                    setShowAttachMenu(false);
                  }}
                  className={cn(
                    "p-2 rounded-full shrink-0 text-muted-foreground hover:text-[#2481cc] dark:hover:text-[#5288c1] transition-colors bg-transparent",
                    showStickerMenu && "text-primary"
                  )}
                  title={showStickerMenu ? "Show Keyboard" : (onSendSticker ? "Sticker Menu" : "Emoji Menu")}
                >
                  {showStickerMenu ? (
                    <Keyboard className="size-5.5" />
                  ) : onSendSticker ? (
                    <Sticker className="size-5.5" />
                  ) : (
                    <Smile className="size-5.5" />
                  )}
                </button>
              )}

              {/* Active Center Panel */}
              {recordingAudioUrl ? (
                // Audio Preview bar
                <div className="flex-1 flex flex-col gap-2.5 px-1.5 py-1 animate-in fade-in duration-150">
                  <audio
                    ref={audioPreviewRef}
                    src={recordingAudioUrl}
                    onEnded={() => setIsPlayingPreview(false)}
                    className="hidden"
                  />
                  {/* Play & Preview bar */}
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleTogglePreviewPlay}
                      className="size-8 rounded-full bg-[#2481cc]/15 hover:bg-[#2481cc]/30 text-[#2481cc] dark:text-[#5288c1] flex items-center justify-center transition-all active:scale-95 shrink-0"
                    >
                      {isPlayingPreview ? (
                        <div className="w-2.5 h-2.5 bg-[#2481cc] rounded-xs" />
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" className="pl-0.5"><path d="M8 5v14l11-7z"/></svg>
                      )}
                    </button>
                    <span className="text-[13px] font-semibold text-foreground flex-1">Voice Note ({formatTime(recordingMs)})</span>
                    <button
                      type="button"
                      onClick={handleDiscardVoiceNote}
                      className="p-1.5 hover:text-destructive text-muted-foreground transition-colors bg-transparent shrink-0"
                      title="Discard Voice Note"
                    >
                      <Trash2 className="size-4.5" />
                    </button>
                  </div>
                  {/* Timer selection pills */}
                  <div className="flex items-center gap-2 border-t border-black/[0.03] dark:border-zinc-800/40 pt-2 pb-0.5">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Timer:</span>
                    <div className="flex gap-1.5">
                      {(["normal", "view_once", "5s", "10s"] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setVoiceExpirationMode(mode)}
                          className={cn(
                            "px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border transition-all",
                            voiceExpirationMode === mode
                              ? mode === "normal"
                                ? "bg-muted border-border text-foreground"
                                : "bg-amber-500 border-amber-400 text-zinc-950"
                              : "bg-transparent border-transparent hover:bg-muted text-muted-foreground"
                          )}
                        >
                          {mode === "normal" && "Normal"}
                          {mode === "view_once" && "Once"}
                          {mode === "5s" && "5s"}
                          {mode === "10s" && "10s"}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : isRecording ? (
                // Recording Mode UI
                <div className="flex-1 flex items-center px-1 animate-in fade-in duration-150">
                  {/* Cancel Recording (Trash) */}
                  <button
                    type="button"
                    onClick={cancelRecording}
                    onMouseDown={(e) => e.preventDefault()}
                    className="p-1 hover:text-destructive text-muted-foreground transition-colors bg-transparent mr-2 shrink-0"
                    title="Cancel recording"
                  >
                    <Trash2 className="size-4.5" />
                  </button>

                  {/* Recording pulse and info */}
                  <span className="inline-block size-2 rounded-full bg-red-500 animate-pulse mr-2 shrink-0" />
                  <span className="text-xs font-semibold text-red-500 uppercase tracking-wider mr-2 shrink-0 animate-pulse">Rec</span>
                  <span className="text-[13px] text-muted-foreground flex-1 truncate">
                    {isRecordLocked ? "Locked Rec..." : "Slide up to Lock"}
                  </span>
                  
                  {/* Slide to lock indicator */}
                  {!isRecordLocked && (
                    <span className="text-[10.5px] text-muted-foreground/60 mr-2 shrink-0 animate-bounce">
                      ↑ Drag Up
                    </span>
                  )}

                  <span className="text-sm tabular-nums text-red-500 font-bold mr-2 shrink-0">
                    {\`\${Math.floor(recordingMs / 60000)}:\${String(Math.floor((recordingMs % 60000) / 1000)).padStart(2, "0")}\`}
                  </span>

                  {/* Stop recording button (only in lock mode) */}
                  {isRecordLocked && (
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="size-6.5 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center transition-all active:scale-95 shrink-0 shadow-sm mr-1"
                      title="Stop recording"
                    >
                      <div className="size-2 bg-white rounded-xs" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex-1 flex flex-col min-w-0">
                  {imageUrl && (
                    <div className="px-2 pt-2 pb-1 relative">
                      <div className="relative inline-block">
                        <img src={imageUrl} alt="upload preview" className="h-14 rounded-md border border-border" />
                        <button
                          onClick={() => {
                            if (onImageChange) onImageChange(null);
                            setTimeout(() => textareaRef.current?.focus(), 50);
                          }}
                          onMouseDown={(e) => e.preventDefault()}
                          className="absolute -top-1.5 -right-1.5 bg-destructive text-white rounded-full p-0.5 shadow-md"
                        >
                          <XIcon className="size-3" />
                        </button>
                      </div>
                    </div>
                  )}
                  <textarea
                    ref={textareaRef}
                    rows={1}
                    placeholder={isSpamLocked ? "⚠️ Sending disabled. Stop spamming!" : "Message"}
                    value={message}
                    disabled={isSpamLocked}
                    onFocus={() => {
                      setShowStickerMenu(false);
                    }}
                    onChange={(e) => {
                      onMessageChange(e.target.value);
                      saveDraft(e.target.value);
                      if (showStickerMenu) setShowStickerMenu(false);
                    }}
                    className="min-h-[36px] max-h-[120px] resize-none border-0 bg-transparent px-2.5 py-1.5 text-[15px] placeholder:text-muted-foreground/45 focus-visible:ring-0 focus-visible:ring-offset-0 focus:outline-none focus:ring-0 w-full overflow-y-auto no-scrollbar"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    onPaste={(e) => {
                      const items = e.clipboardData?.items;
                      if (items) {
                        for (let i = 0; i < items.length; i++) {
                          if (items[i].type.indexOf("image") !== -1) {
                            const file = items[i].getAsFile();
                            if (file) {
                              e.preventDefault();
                              const reader = new FileReader();
                              reader.onload = (event) => {
                                if (event.target?.result && typeof event.target.result === "string") {
                                  if (onSendSticker) {
                                    onSendSticker("emoji_kitchen", event.target.result, replyingTo || undefined);
                                  }
                                }
                              };
                              reader.readAsDataURL(file);
                            }
                          }
                        }
                      }
                    }}
                  />
                </div>
              )}

              {/* Attachment Button (Paperclip) */}
            {!isRecording && !message.trim() && !recordingAudioUrl && (
              <div className="shrink-0 relative flex items-center pr-0.5">
                <input
                  type="file"
                  accept="image/*,video/*"
                  className="hidden"
                  ref={fileInputRef}
                  onChange={(e) => { handleFileChange(e); }}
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
                  title="Attach file"
                >
                  <PaperclipIcon className="size-5" />
                </button>
              </div>
            )}

            {/* Integrated Send/Mic Button (Inside the bottom row of the pill!) */}
            <div className="shrink-0 pl-1 pr-1.5 flex items-end pb-1.5">
              {recordingAudioUrl ? (
                <Button
                  size="icon"
                  onClick={handleSendVoiceNote}
                  onMouseDown={(e) => e.preventDefault()}
                  className="size-8.5 rounded-full bg-[#2481cc] hover:bg-[#2072b4] dark:bg-[#2b5278] dark:hover:bg-[#244263] text-white transition-all hover:scale-105 active:scale-95 flex items-center justify-center border-0"
                  title="Send voice note"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>
                </Button>
              ) : message.trim() || imageUrl || !onVoiceSend ? (
                <Button
                  size="icon"
                  onClick={handleSend}
                  onMouseDown={(e) => e.preventDefault()}
                  disabled={isSpamLocked || (!message.trim() && !imageUrl)}
                  className="size-8.5 rounded-full bg-[#2481cc] hover:bg-[#2072b4] dark:bg-[#2b5278] dark:hover:bg-[#244263] text-white transition-all hover:scale-105 active:scale-95 disabled:opacity-50 flex items-center justify-center border-0"
                  title="Send message"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onMouseDown={(e) => { e.preventDefault(); handleRecordMouseDown(e); }}
                  onMouseUp={(e) => { e.preventDefault(); handleRecordMouseUp(); }}
                  onTouchStart={(e) => { e.preventDefault(); handleRecordMouseDown(e); }}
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
              )}
            </div>`;

if (content.includes(targetBottomRow)) {
  content = content.replace(targetBottomRow, replacementBottomRow);
  console.log("JSX input bar & preview layouts updated!");
} else {
  console.error("targetBottomRow not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-conversation-view.tsx updates done!");

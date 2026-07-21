const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const startMarker = "// ── Voice recording state ──";
const endMarker = "// Timer countdown";

const startIndex = content.indexOf(startMarker);
const endIndex = content.indexOf(endMarker);

if (startIndex !== -1 && endIndex !== -1) {
  const before = content.slice(0, startIndex);
  const after = content.slice(endIndex);
  
  const replacementRecordingCode = `// ── Voice recording state ──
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
  }, []);

  `;

  content = before + replacementRecordingCode + after;
  console.log("Boundary marker replacement for recording state and methods succeeded!");
} else {
  console.error("Boundary markers not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-conversation-view.tsx marker updates complete!");

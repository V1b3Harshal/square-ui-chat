import React, { useState, useEffect, useRef } from "react";
import { Video, Trash2, Send, X, RotateCw, RefreshCw, Volume2, VolumeX, Clock } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface VideoNoteRecorderProps {
  isOpen: boolean;
  onClose: () => void;
  onSend: (videoBlob: Blob, viewOnce: boolean, expiresIn?: number) => void;
}

export function VideoNoteRecorder({ isOpen, onClose, onSend }: VideoNoteRecorderProps) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [recording, setRecording] = useState<boolean>(false);
  const [seconds, setSeconds] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [focusRing, setFocusRing] = useState<{ x: number; y: number } | null>(null);

  // Preview state
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewMuted, setPreviewMuted] = useState<boolean>(true);
  const [expirationMode, setExpirationMode] = useState<"normal" | "view_once" | "5s" | "10s">("normal");

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize/re-initialize camera stream based on facingMode
  useEffect(() => {
    if (!isOpen || recordedBlob) return;

    async function startCamera() {
      try {
        setErrorMsg("");
        if (stream) {
          stream.getTracks().forEach((track) => track.stop());
        }

        const constraints: MediaStreamConstraints = {
          video: {
            facingMode,
            width: { ideal: 480 },
            height: { ideal: 640 },
            aspectRatio: 0.75 // 3:4 vertical layout
          },
          audio: true,
        };

        const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      } catch (err: any) {
        console.error("[video-note-recorder] Camera access failed:", err);
        setErrorMsg("Failed to access camera/mic. Please check permissions.");
      }
    }

    startCamera();

    return () => {
      // Don't kill tracks on every render, but clean up on unmount or when recorder is closed
    };
  }, [isOpen, facingMode, recordedBlob]);

  // Stop camera tracks helper
  const stopCameraTracks = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
  };

  const cleanupAll = () => {
    stopCameraTracks();
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setRecording(false);
    setSeconds(0);
    chunksRef.current = [];
    setRecordedBlob(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
  };

  const handleStartRecording = () => {
    if (!stream) return;
    try {
      chunksRef.current = [];
      const mimeOptions = [
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm",
        "video/mp4"
      ];
      
      let mimeType = "";
      for (const mime of mimeOptions) {
        if (MediaRecorder.isTypeSupported(mime)) {
          mimeType = mime;
          break;
        }
      }

      const mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const videoBlob = new Blob(chunksRef.current, { type: mimeType || "video/webm" });
        if (videoBlob.size > 0) {
          setRecordedBlob(videoBlob);
          setPreviewUrl(URL.createObjectURL(videoBlob));
        }
        stopCameraTracks();
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start(250); // Slice size
      setRecording(true);

      // Start timer with 30s limit to save CDN bandwidth
      setSeconds(0);
      timerRef.current = setInterval(() => {
        setSeconds((prev) => {
          if (prev >= 29) {
            // Stop automatically at 30 seconds
            handleStopRecording();
            return 30;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err) {
      console.error("[video-recorder] MediaRecorder start error:", err);
    }
  };

  const handleStopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  const handleRetake = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    setRecordedBlob(null);
    setSeconds(0);
  };

  const handleSendAction = () => {
    if (!recordedBlob) return;
    const viewOnce = expirationMode !== "normal";
    let expiresIn: number | undefined = undefined;
    if (expirationMode === "5s") expiresIn = 5;
    else if (expirationMode === "10s") expiresIn = 10;

    onSend(recordedBlob, viewOnce, expiresIn);
    cleanupAll();
    onClose();
  };

  const handleVideoClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (recording) return; // Ignore click during recording
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setFocusRing({ x, y });
    setTimeout(() => setFocusRing(null), 800);
  };

  const toggleCamera = () => {
    if (recording) return;
    setFacingMode((prev) => (prev === "user" ? "environment" : "user"));
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  // Safe closing wrapper
  const handleModalOpenChange = (open: boolean) => {
    if (!open) {
      cleanupAll();
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleModalOpenChange}>
      <DialogContent className="max-w-[360px] p-0 overflow-hidden bg-zinc-950 border border-zinc-900 text-white rounded-3xl shadow-2xl">
        <DialogTitle className="sr-only">Camera Recorder</DialogTitle>
        <DialogDescription className="sr-only">Record a video note to send in chat.</DialogDescription>

        {/* Top Header Bar */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-900 shrink-0">
          <span className="text-[14px] font-bold text-zinc-300">
            {recordedBlob ? "Preview Video Note" : "Camera Record"}
          </span>
          <button
            onClick={() => {
              cleanupAll();
              onClose();
            }}
            className="p-1 hover:bg-zinc-900 rounded-full text-zinc-400 hover:text-white transition-colors"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Viewport Frame */}
        <div className="relative w-full aspect-[3/4] bg-black flex items-center justify-center overflow-hidden">
          {errorMsg ? (
            <div className="text-xs text-center text-rose-500 px-4">{errorMsg}</div>
          ) : recordedBlob && previewUrl ? (
            // Preview Player Loop
            <div className="relative w-full h-full flex items-center justify-center">
              <video
                ref={previewVideoRef}
                src={previewUrl}
                autoPlay
                loop
                muted={previewMuted}
                playsInline
                className="w-full h-full object-cover scale-x-[-1]"
              />
              {/* Mute toggle overlay button */}
              <button
                onClick={() => setPreviewMuted(prev => !prev)}
                className="absolute bottom-3 left-3 bg-black/60 hover:bg-black/85 text-white p-2 rounded-full backdrop-blur-xs transition-colors"
              >
                {previewMuted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
              </button>
            </div>
          ) : (
            // Live Stream
            <div className="relative w-full h-full flex items-center justify-center" onClick={handleVideoClick}>
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className={cn("w-full h-full object-cover", facingMode === "user" && "scale-x-[-1]")}
              />

              {/* Focus Ring animation */}
              {focusRing && (
                <div
                  className="absolute border-2 border-amber-400 rounded-full size-12 pointer-events-none animate-ping"
                  style={{ left: focusRing.x - 24, top: focusRing.y - 24 }}
                />
              )}

              {/* Duration / Status Message (Floating) */}
              <div className="absolute top-3 right-3 bg-black/60 text-white text-[11px] font-bold px-3 py-1.5 rounded-full backdrop-blur-xs flex items-center gap-1.5 select-none font-mono">
                {recording ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                    <span className="text-rose-400">{formatTime(seconds)} / 0:30</span>
                  </>
                ) : (
                  <span className="text-zinc-300">Live Note</span>
                )}
              </div>

              {/* Camera Switcher (Floating) */}
              {!recording && (
                <button
                  onClick={toggleCamera}
                  className="absolute bottom-3 right-3 bg-black/60 hover:bg-black/85 text-white p-2.5 rounded-full backdrop-blur-xs transition-colors shadow-lg active:scale-95"
                  title="Switch Camera"
                >
                  <RefreshCw className="size-4.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Footer controls & timer configurations */}
        <div className="p-4 bg-zinc-950 border-t border-zinc-900 flex flex-col gap-3 shrink-0">
          {recordedBlob ? (
            // Preview Controls
            <div className="flex flex-col gap-3">
              {/* Expiration Timer Selector */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Disappearing Timer</span>
                <div className="grid grid-cols-4 gap-1.5">
                  {(["normal", "view_once", "5s", "10s"] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setExpirationMode(mode)}
                      className={cn(
                        "py-1.5 px-1 rounded-lg text-[11px] font-bold border transition-all text-center",
                        expirationMode === mode
                          ? mode === "normal"
                            ? "bg-zinc-800 border-zinc-700 text-zinc-100"
                            : "bg-amber-500 border-amber-400 text-zinc-950"
                          : "bg-transparent border-zinc-900 hover:bg-zinc-900 text-zinc-400"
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

              {/* Send or Delete actions */}
              <div className="flex items-center justify-end gap-3.5 pt-1 border-t border-zinc-900/60 mt-1">
                <button
                  onClick={handleRetake}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl hover:bg-zinc-900 text-[13px] font-bold text-zinc-400 hover:text-white transition-colors"
                >
                  <Trash2 className="size-4" />
                  <span>Retake</span>
                </button>
                <button
                  onClick={handleSendAction}
                  className="flex items-center gap-1.5 px-6 py-2.5 bg-[#2481cc] hover:bg-[#2481cc]/95 text-white text-[13px] font-bold rounded-xl transition-colors shadow-lg active:scale-95"
                >
                  <Send className="size-4" />
                  <span>Send</span>
                </button>
              </div>
            </div>
          ) : (
            // Camera Controls
            <div className="flex items-center justify-center py-2.5">
              {recording ? (
                <button
                  onClick={handleStopRecording}
                  className="w-16 h-16 rounded-full border-4 border-zinc-800 bg-rose-500 hover:bg-rose-600 flex items-center justify-center transition-all shadow-md active:scale-95 animate-pulse"
                  title="Stop Recording"
                >
                  <div className="w-5 h-5 bg-white rounded-xs" />
                </button>
              ) : (
                <button
                  onClick={handleStartRecording}
                  disabled={!!errorMsg}
                  className="w-16 h-16 rounded-full border-4 border-zinc-800 bg-white hover:bg-zinc-100 flex items-center justify-center transition-all shadow-md disabled:opacity-50 active:scale-95"
                  title="Record Video Note"
                >
                  <div className="w-6 h-6 bg-rose-500 rounded-full" />
                </button>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

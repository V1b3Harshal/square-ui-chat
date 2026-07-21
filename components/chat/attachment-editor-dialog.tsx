import React, { useState, useEffect, useRef, useCallback } from "react";
import { 
  Check, 
  X, 
  Undo, 
  Pencil, 
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Droplet,
  Highlighter,
  Eraser,
  Square,
  Circle,
  Minus,
  ArrowUpRight,
  Type,
  FileIcon,
  Video,
  Sliders,
  Clock,
  Eye,
  EyeOff
} from "lucide-react";
import { Cropper, CropperRef } from "react-mobile-cropper";
import "react-mobile-cropper/dist/style.css";
import Slider from "rc-slider";
import "rc-slider/assets/index.css";
import { HexColorPicker } from "react-colorful";
import { cn } from "@/lib/utils";

interface AttachmentEditorDialogProps {
  files: (File | string)[];
  isOpen: boolean;
  onClose: () => void;
  onSend: (items: { finalData: string | File; caption: string; viewOnce: boolean; expiresIn?: number; isGenericFile?: boolean; isVideo?: boolean; videoTrimRange?: [number, number]; videoQuality?: string }[]) => void;
  defaultViewOnce?: boolean;
}

interface HistoryState {
  croppedImageSrc: string;
  doodleData: string;
  blurMaskData: string;
  strokes: Stroke[];
}

export type Point = { x: number; y: number };
export type Stroke = {
  points: Point[];
  color: string;
  size: number;
  isEraser: boolean;
};

const createImg = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", (error) => reject(error));
    image.setAttribute("crossOrigin", "anonymous");
    image.src = url;
  });

const getFitDimensions = (
  imgWidth: number,
  imgHeight: number,
  containerWidth: number,
  containerHeight: number
) => {
  if (!imgWidth || !imgHeight || !containerWidth || !containerHeight) {
    return { width: 320, height: 320 };
  }
  const imgRatio = imgWidth / imgHeight;
  const containerRatio = containerWidth / containerHeight;

  if (imgRatio > containerRatio) {
    return {
      width: containerWidth,
      height: Math.floor(containerWidth / imgRatio),
    };
  } else {
    return {
      width: Math.floor(containerHeight * imgRatio),
      height: containerHeight,
    };
  }
};



/**
 * Renders a blurred version of sourceImage, masked by maskImage, onto a canvas at (w x h).
 * Returns the composited canvas. Used both for preview and final output to guarantee identical results.
 */
const renderBlurredComposite = (
  sourceImage: HTMLImageElement | HTMLCanvasElement,
  maskImage: HTMLImageElement | HTMLCanvasElement,
  w: number,
  h: number,
  blurRadius: number
): HTMLCanvasElement => {
  const pad = Math.round(blurRadius * 3); // Scale padding with blur radius

  // Step 1: Create padded source for edge-safe blur
  const padCanvas = document.createElement("canvas");
  padCanvas.width = w + pad * 2;
  padCanvas.height = h + pad * 2;
  const padCtx = padCanvas.getContext("2d")!;
  // Stretch to fill padding area
  padCtx.drawImage(sourceImage, 0, 0, w + pad * 2, h + pad * 2);
  // Draw exact image centered on top
  padCtx.drawImage(sourceImage, pad, pad, w, h);

  // Step 2: Apply gaussian blur to padded canvas
  const blurCanvas = document.createElement("canvas");
  blurCanvas.width = w + pad * 2;
  blurCanvas.height = h + pad * 2;
  const blurCtx = blurCanvas.getContext("2d")!;
  blurCtx.filter = `blur(${blurRadius}px)`;
  blurCtx.drawImage(padCanvas, 0, 0);

  // Step 3: Crop center back to original dimensions
  const croppedBlur = document.createElement("canvas");
  croppedBlur.width = w;
  croppedBlur.height = h;
  const croppedCtx = croppedBlur.getContext("2d")!;
  croppedCtx.drawImage(blurCanvas, pad, pad, w, h, 0, 0, w, h);

  // Step 4: Apply mask — keep only blurred pixels where mask has content
  croppedCtx.globalCompositeOperation = "destination-in";
  croppedCtx.drawImage(maskImage, 0, 0, w, h);
  croppedCtx.globalCompositeOperation = "source-over";

  return croppedBlur;
};

const formatVideoTime = (seconds: number): string => {
  if (isNaN(seconds) || seconds === null || seconds < 0) return "00:00";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const sStr = s.toString().padStart(2, "0");
  if (h > 0) {
    const mStr = m.toString().padStart(2, "0");
    return `${h}:${mStr}:${sStr}`;
  }
  const mStr = m.toString().padStart(2, "0");
  return `${mStr}:${sStr}`;
};

interface ExpandingCaptionInputProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}

function ExpandingCaptionInput({ value, onChange, placeholder = "Add a caption..." }: ExpandingCaptionInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${Math.max(textarea.scrollHeight, 36)}px`;
      if (textarea.scrollHeight > 120) {
        textarea.style.height = "120px";
      }
    }
  }, [value]);

  return (
    <textarea
      ref={textareaRef}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={1}
      className="w-full bg-muted border-0 rounded-xl px-4 py-2 text-[13px] text-foreground placeholder:text-muted-foreground focus:outline-none resize-none no-scrollbar transition-colors leading-relaxed"
      style={{ minHeight: "36px", maxHeight: "120px" }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.stopPropagation();
        }
      }}
    />
  );
}

const trimVideoBlob = async (
  file: File,
  startTime: number,
  endTime: number,
  onProgress?: (progress: number) => void
): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.src = URL.createObjectURL(file);
    video.muted = true;
    video.playsInline = true;
    video.playbackRate = 3.0; // Fast playback recording

    video.oncanplaythrough = () => {
      video.oncanplaythrough = null;
      video.currentTime = startTime;
      
      video.onseeked = () => {
        video.onseeked = null;
        let stream: MediaStream;
        try {
          stream = (video as any).captureStream ? (video as any).captureStream() : (video as any).mozCaptureStream();
        } catch (e) {
          reject(new Error("Browser does not support capturing media stream from video element"));
          return;
        }

        let audioCtx: AudioContext | null = null;
        let dest: MediaStreamAudioDestinationNode | null = null;
        let source: MediaElementAudioSourceNode | null = null;
        
        try {
          audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
          source = audioCtx.createMediaElementSource(video);
          dest = audioCtx.createMediaStreamDestination();
          source.connect(dest);
        } catch (audioErr) {
          console.warn("Web Audio capture failed, clipping without custom audio route:", audioErr);
        }

        const combinedStream = new MediaStream();
        stream.getVideoTracks().forEach(track => combinedStream.addTrack(track));
        if (dest) {
          dest.stream.getAudioTracks().forEach(track => combinedStream.addTrack(track));
        } else {
          stream.getAudioTracks().forEach(track => combinedStream.addTrack(track));
        }

        const chunks: BlobPart[] = [];
        let recorder: MediaRecorder;
        
        try {
          recorder = new MediaRecorder(combinedStream, { mimeType: "video/webm;codecs=vp9,opus" });
        } catch (e) {
          try {
            recorder = new MediaRecorder(combinedStream, { mimeType: "video/webm" });
          } catch (e2) {
            recorder = new MediaRecorder(combinedStream);
          }
        }

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            chunks.push(ev.data);
          }
        };

        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: recorder.mimeType || "video/webm" });
          resolve(blob);
          URL.revokeObjectURL(video.src);
          if (audioCtx) {
            audioCtx.close();
          }
        };

        recorder.start();
        video.play();

        const checkInterval = setInterval(() => {
          const current = video.currentTime;
          if (current >= endTime || video.ended) {
            clearInterval(checkInterval);
            video.pause();
            recorder.stop();
          } else {
            const pct = Math.round(((current - startTime) / (endTime - startTime)) * 100);
            onProgress?.(Math.min(99, pct));
          }
        }, 100);
      };
    };

    video.onerror = (err) => {
      reject(err);
    };
  });
};

export function AttachmentEditorDialog({ files, isOpen, onClose, onSend, defaultViewOnce = false }: AttachmentEditorDialogProps) {
  const [activeTab, setActiveTab] = useState<"main" | "crop" | "draw">("main");
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [processingText, setProcessingText] = useState<string>("");

  // States dictionary for each file in the files array
  const [fileStates, setFileStates] = useState<Record<number, {
    croppedImageSrc: string;
    doodleData: string;
    blurMaskData: string;
    strokes: Stroke[];
    
    videoTrimRange?: [number, number];
    videoDuration?: number;
    videoQuality?: "original" | "compressed";

    historyList: HistoryState[];
    historyIndex: number;
    caption: string;
    expirationMode: "normal" | "view_once" | "5s" | "10s";
  }>>({});

  // Active configurations for CURRENT file index
  const [croppedImageSrc, setCroppedImageSrc] = useState<string>("");
  const [videoTrimRange, setVideoTrimRange] = useState<[number, number]>([0, 0]);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [videoQuality, setVideoQuality] = useState<"original" | "compressed">("original");
  const [videoThumbnails, setVideoThumbnails] = useState<string[]>([]);
  const [isGeneratingThumbnails, setIsGeneratingThumbnails] = useState(false);
  const hiddenVideoRef = useRef<HTMLVideoElement>(null);
  const activeVideoRef = useRef<HTMLVideoElement>(null);
  const [doodleData, setDoodleData] = useState<string>(""); // Base64 transparent PNG overlay (pen / highlighter)
  const [blurMaskData, setBlurMaskData] = useState<string>(""); // Base64 transparent black mask for blur brush
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [currentStroke, setCurrentStroke] = useState<Stroke | null>(null);
  const doodleCanvasRef = useRef<HTMLCanvasElement>(null);
  const [historyList, setHistoryList] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [caption, setCaption] = useState<string>("");
  const [expirationMode, setExpirationMode] = useState<"normal" | "view_once" | "5s" | "10s">(defaultViewOnce ? "view_once" : "normal");
  const lastLoadedIndexRef = useRef<number>(0);

  // Pre-rendered blur composite for main preview (canvas-based, not CSS)
  const [blurPreviewDataUrl, setBlurPreviewDataUrl] = useState<string>("");

  // Active Brush selection: pen, blur, eraser
  type BrushType = "pen" | "blur" | "eraser";
  const [activeBrush, setActiveBrush] = useState<BrushType>("pen");
  const activeBrushRef = useRef<BrushType>("pen");

  const [brushOpacity, setBrushOpacity] = useState<number>(1.0);
  const brushOpacityRef = useRef<number>(1.0);

  const [showColorPicker, setShowColorPicker] = useState<boolean>(false);

  // Generates a dynamic SVG cursor representing the active brush size/radius
  const getCustomCursor = () => {
    // For pen: we can approximate brush sizes
    // For blur/eraser: brush radius * 4 is the actual stroke width
    let strokeSize = brushRadius * 4;
    if (activeBrush === "pen") {
      strokeSize = brushRadius < 4 ? 6 : brushRadius < 8 ? 12 : brushRadius < 12 ? 20 : 28;
    }

    const size = Math.max(16, strokeSize + 8);
    const center = size / 2;
    const radius = strokeSize / 2;

    const svg = `
      <svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}' viewBox='0 0 ${size} ${size}'>
        <circle cx='${center}' cy='${center}' r='${radius}' stroke='white' stroke-width='1.5' fill='none' />
        <circle cx='${center}' cy='${center}' r='${radius}' stroke='rgba(0, 0, 0, 0.5)' stroke-width='0.5' fill='none' />
        <circle cx='${center}' cy='${center}' r='1' fill='white' />
      </svg>
    `.trim().replace(/\s+/g, ' ');

    const encodedSvg = encodeURIComponent(svg);
    return `url("data:image/svg+xml;utf8,${encodedSvg}") ${center} ${center}, crosshair`;
  };

  // Sync brush selection to ref
  useEffect(() => {
    activeBrushRef.current = activeBrush;
  }, [activeBrush]);

  useEffect(() => {
    brushOpacityRef.current = brushOpacity;
  }, [brushOpacity]);

  // References
  const cropperRef = useRef<CropperRef>(null);
  const colorSliderRef = useRef<HTMLDivElement>(null);
  
  const [brushColor, setBrushColor] = useState<string>("#ff3b30");
  const brushColorRef = useRef<string>("#ff3b30");
  
  const [brushRadius, setBrushRadius] = useState<number>(4);
  const brushRadiusRef = useRef<number>(4);

  const [fitDims, setFitDims] = useState<{ width: number; height: number }>({ width: 320, height: 320 });
  const fitDimsRef = useRef<{ width: number; height: number }>({ width: 320, height: 320 });
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number>(0);

  // Live Blur Canvas refs (standalone canvas-based blur brush)
  const blurVisibleCanvasRef = useRef<HTMLCanvasElement | null>(null);  // What user sees: blurred pixels
  const blurBufferCanvasRef = useRef<HTMLCanvasElement | null>(null);   // Hidden: pre-blurred full image
  const blurMaskCanvasRef = useRef<HTMLCanvasElement | null>(null);     // Hidden: tracks brush strokes as black paths
  const blurInteractionRef = useRef<HTMLCanvasElement | null>(null);    // Transparent: captures pointer events on top
  const baseImageEl = useRef<HTMLImageElement | null>(null);
  const isBlurDrawing = useRef<boolean>(false);
  const lastBlurPoint = useRef<{ x: number; y: number } | null>(null);
  const isEraserDrawing = useRef<boolean>(false);
  const lastEraserPoint = useRef<{ x: number; y: number } | null>(null);
  const blurBufferReady = useRef<boolean>(false);

  // Sync brush radius and color refs
  useEffect(() => {
    brushColorRef.current = brushColor;
  }, [brushColor]);

  useEffect(() => {
    brushRadiusRef.current = brushRadius;
  }, [brushRadius]);

  // Keep fitDimsRef in sync
  useEffect(() => {
    fitDimsRef.current = fitDims;
  }, [fitDims]);

  const isVideoFile = (f: File | string | undefined) => {
    if (!f) return false;
    return f instanceof File
      ? f.type.startsWith("video/")
      : typeof f === "string"
        ? f.startsWith("data:video/") || f.includes(".mp4") || f.includes(".webm")
        : false;
  };

  const isGenericFile = (f: File | string | undefined) => {
    if (!f) return false;
    if (f instanceof File) {
      return !f.type.startsWith("image/") && !f.type.startsWith("video/");
    }
    return false;
  };

  const currentFile = files[currentIndex];
  const isCurrentVideo = isVideoFile(currentFile);
  const isCurrentGenericFile = isGenericFile(currentFile);

  // Reset everything when dialog opens
  useEffect(() => {
    if (!isOpen || files.length === 0) return;

    setFileStates({});
    setCurrentIndex(0);
    loadIndexState(0, {});
    setActiveBrush("pen");
    setActiveTab("main");
    setBlurPreviewDataUrl("");
  }, [isOpen, files]);

  // Load state or load raw file contents for the selected index
  const loadIndexState = (idx: number, currentMapping: typeof fileStates) => {
    const state = currentMapping[idx] || fileStates[idx];
    if (state) {
      setCroppedImageSrc(state.croppedImageSrc);
      setDoodleData(state.doodleData || "");
      setBlurMaskData(state.blurMaskData || "");
      setStrokes(state.strokes || []);
      
      setVideoTrimRange(state.videoTrimRange || [0, 0]);
      setVideoDuration(state.videoDuration || 0);
      setVideoQuality(state.videoQuality || "original");

      setHistoryList(state.historyList || []);
      setHistoryIndex(state.historyIndex);
      setCaption(state.caption);
      setExpirationMode(state.expirationMode);
      lastLoadedIndexRef.current = idx;
    } else {
      const activeFile = files[idx];
      if (!activeFile) return;

      if (typeof activeFile === "string") {
        initForSrc(activeFile);
      } else {
        if (isVideoFile(activeFile) || isGenericFile(activeFile)) {
          initForSrc(URL.createObjectURL(activeFile));
        } else {
          const reader = new FileReader();
          reader.onload = (e) => {
            if (e.target?.result && typeof e.target.result === "string") {
              initForSrc(e.target.result);
            }
          };
          reader.readAsDataURL(activeFile);
        }
      }
    }
  };

  const initForSrc = (src: string) => {
    setCroppedImageSrc(src);
    setVideoThumbnails([]);
    setDoodleData("");
    setBlurMaskData("");
    setStrokes([]);
    setBlurPreviewDataUrl("");
    setVideoTrimRange([0, 0]);
    setVideoDuration(0);
    setVideoQuality("original");
    
    // Initialize if we haven't seen this file yet
    if (!fileStates[currentIndex]) {
      const initialState = {
        croppedImageSrc: src,
        doodleData: "",
        blurMaskData: "",
        strokes: [],
        videoTrimRange: [0, 0] as [number, number],
        videoDuration: 0,
        videoQuality: "original" as const,
        historyList: [{
          croppedImageSrc: src,
          doodleData: "",
          blurMaskData: "",
          strokes: [],
        }],
        historyIndex: 0,
        caption: "",
        expirationMode: defaultViewOnce ? "view_once" as const : "normal" as const
      };
      setHistoryList(initialState.historyList);
      setHistoryIndex(0);
      setCaption("");
      setExpirationMode(defaultViewOnce ? "view_once" : "normal");
    }
    lastLoadedIndexRef.current = currentIndex;
  };

  // Sync edits back to fileStates in real-time
  useEffect(() => {
    if (!isOpen || files.length === 0) return;
    if (currentIndex !== lastLoadedIndexRef.current) return;

    setFileStates(prev => ({
      ...prev,
      [currentIndex]: {
        croppedImageSrc,
        doodleData,
        blurMaskData,
        strokes,
        videoTrimRange,
        videoDuration,
        videoQuality,
        historyList,
        historyIndex,
        caption,
        expirationMode
      }
    }));
  }, [
    currentIndex,
    croppedImageSrc,
    doodleData,
    blurMaskData,
    strokes,
    videoTrimRange,
    videoDuration,
    videoQuality,
    historyList,
    historyIndex,
    caption,
    expirationMode,
    isOpen
  ]);

  const goToIndex = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= files.length) return;
    setCurrentIndex(nextIdx);
    loadIndexState(nextIdx, fileStates);
    setActiveTab("main");
  };

  // Touch triggers for swiping
  const handleTouchStartAll = (e: React.TouchEvent) => {
    if (activeTab === "main" && e.touches.length === 1) {
      touchStartX.current = e.touches[0].clientX;
    }
  };

  const handleTouchEndAll = (e: React.TouchEvent) => {
    if (activeTab === "main" && e.touches.length === 0) {
      const diffX = touchStartX.current - e.changedTouches[0].clientX;
      if (diffX > 60) {
        if (currentIndex < files.length - 1) goToIndex(currentIndex + 1);
      } else if (diffX < -60) {
        if (currentIndex > 0) goToIndex(currentIndex - 1);
      }
    }
  };

  // Update fit dimensions — only recalculate when the source image changes, NOT on tab switch
  useEffect(() => {
    if (!croppedImageSrc || !containerRef.current) return;
    
    const containerWidth = (containerRef.current.clientWidth || 320) - 16;
    const containerHeight = (containerRef.current.clientHeight || 320) - 16;

    const img = new Image();
    img.onload = () => {
      const fit = getFitDimensions(
        img.width,
        img.height,
        containerWidth,
        containerHeight
      );
      setFitDims(fit);
    };
    img.src = croppedImageSrc;
  }, [croppedImageSrc, isOpen]);

  // ─── Regenerate blur preview composite when blurMaskData or croppedImageSrc changes ───
  // This renders a canvas-based blur composite for the main preview tab,
  // ensuring it looks IDENTICAL to what gets exported.
  useEffect(() => {
    if (!blurMaskData || !croppedImageSrc) {
      setBlurPreviewDataUrl("");
      return;
    }

    const generatePreview = async () => {
      try {
        const [srcImg, maskImg] = await Promise.all([
          createImg(croppedImageSrc),
          createImg(blurMaskData)
        ]);
        const w = fitDimsRef.current.width;
        const h = fitDimsRef.current.height;
        const composite = renderBlurredComposite(srcImg, maskImg, w, h, 20);
        setBlurPreviewDataUrl(composite.toDataURL("image/png"));
      } catch (err) {
        console.error("Failed to generate blur preview:", err);
        setBlurPreviewDataUrl("");
      }
    };

    generatePreview();
  }, [blurMaskData, croppedImageSrc, fitDims]);

  // ─── Standalone Canvas-Based Blur Brush System ───
  // Pre-render the blurred image buffer when entering draw mode
  const initBlurBuffer = () => {
    const bufferCanvas = blurBufferCanvasRef.current;
    const img = baseImageEl.current;
    if (!bufferCanvas || !img) return;

    const w = fitDimsRef.current.width;
    const h = fitDimsRef.current.height;

    bufferCanvas.width = w;
    bufferCanvas.height = h;

    // Create a temporary canvas from the base image at fitDims resolution
    const srcCanvas = document.createElement("canvas");
    srcCanvas.width = w;
    srcCanvas.height = h;
    const srcCtx = srcCanvas.getContext("2d");
    if (!srcCtx) return;
    srcCtx.drawImage(img, 0, 0, w, h);

    // Use the shared blur renderer at screen resolution
    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = w;
    maskCanvas.height = h;
    const maskCtx = maskCanvas.getContext("2d");
    if (!maskCtx) return;
    // Fill entire mask — we want the full blurred buffer
    maskCtx.fillStyle = "black";
    maskCtx.fillRect(0, 0, w, h);

    const blurResult = renderBlurredComposite(srcCanvas, maskCanvas, w, h, 20);

    const ctx = bufferCanvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(blurResult, 0, 0);
    }

    blurBufferReady.current = true;
  };

  // Composite: stamp blurred pixels through the mask onto visible canvas
  const renderBlurComposite = () => {
    const visible = blurVisibleCanvasRef.current;
    const buffer = blurBufferCanvasRef.current;
    const mask = blurMaskCanvasRef.current;
    if (!visible || !buffer || !mask || !blurBufferReady.current) return;

    const ctx = visible.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, visible.width, visible.height);
    // Draw the mask (black brush strokes)
    ctx.drawImage(mask, 0, 0);
    // Use source-in to only keep blurred pixels where mask is painted
    ctx.globalCompositeOperation = "source-in";
    ctx.drawImage(buffer, 0, 0);
    ctx.globalCompositeOperation = "source-over";
  };

  // Get pointer position relative to the blur interaction canvas
  const getBlurPointerPos = (e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const canvas = blurInteractionRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height
    };
  };

  // Draw a line segment on the mask canvas
  const drawBlurLineOnMask = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    const mask = blurMaskCanvasRef.current;
    if (!mask) return;
    const ctx = mask.getContext("2d");
    if (!ctx) return;

    const strokeWidth = brushRadiusRef.current * 4; // scale up for visible blur area
    ctx.strokeStyle = "black";
    ctx.fillStyle = "black";
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    // Also stamp a circle at the point for single-click/tap dots
    ctx.beginPath();
    ctx.arc(to.x, to.y, strokeWidth / 2, 0, Math.PI * 2);
    ctx.fill();
  };

  // --- DOODLE DRAWING LOGIC ---
  const handleDoodlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeBrush === "blur") return; // Let blur overlay handle it
    
    const canvas = doodleCanvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    setCurrentStroke({
      points: [{ x, y }],
      color: activeBrush === "eraser" ? "transparent" : brushColor,
      size: brushRadius,
      isEraser: activeBrush === "eraser"
    });
    
    // Also, if the user clicked with the eraser, we should trigger blur erasing just in case
    if (activeBrush === "eraser") {
      handleEraserPointerDown(e);
    }
  };

  const handleDoodlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeBrush === "blur") return;
    
    if (activeBrush === "eraser") {
      handleEraserPointerMove(e);
    }
    
    if (!currentStroke) return;
    
    const canvas = doodleCanvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    setCurrentStroke(prev => {
      if (!prev) return null;
      return {
        ...prev,
        points: [...prev.points, { x, y }]
      };
    });
  };

  const handleDoodlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeBrush === "blur") return;
    
    if (activeBrush === "eraser") {
      handleEraserPointerUp();
    }
    
    if (currentStroke) {
      setStrokes(prev => [...prev, currentStroke]);
      setCurrentStroke(null);
    }
  };

  // Render loop for doodle strokes
  useEffect(() => {
    const canvas = doodleCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Smooth lines
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    
    const drawStroke = (stroke: Stroke) => {
      if (stroke.points.length === 0) return;
      
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
      }
      
      if (stroke.isEraser) {
        ctx.globalCompositeOperation = "destination-out";
        ctx.lineWidth = stroke.size * 2; // Erasing usually covers a bit more area
        ctx.strokeStyle = "rgba(0,0,0,1)";
      } else {
        ctx.globalCompositeOperation = "source-over";
        ctx.lineWidth = stroke.size;
        ctx.strokeStyle = stroke.color;
      }
      
      ctx.stroke();
    };
    
    // Draw committed strokes
    strokes.forEach(drawStroke);
    
    // Draw current active stroke
    if (currentStroke) {
      drawStroke(currentStroke);
    }
    
    // Reset composite operation
    ctx.globalCompositeOperation = "source-over";
    
  }, [strokes, currentStroke, activeTab]);

  const handleBlurPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeBrushRef.current !== "blur") return;
    e.preventDefault();
    e.stopPropagation();
    (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);

    isBlurDrawing.current = true;
    const pos = getBlurPointerPos(e);
    lastBlurPoint.current = pos;

    // Draw initial dot
    drawBlurLineOnMask(pos, pos);
    renderBlurComposite();
  };

  const handleBlurPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isBlurDrawing.current || activeBrushRef.current !== "blur") return;
    e.preventDefault();
    e.stopPropagation();

    const pos = getBlurPointerPos(e);
    if (lastBlurPoint.current) {
      drawBlurLineOnMask(lastBlurPoint.current, pos);
      renderBlurComposite();
    }
    lastBlurPoint.current = pos;
  };

  const handleBlurPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeBrushRef.current !== "blur") return;
    e.preventDefault();
    e.stopPropagation();
    isBlurDrawing.current = false;
    lastBlurPoint.current = null;
  };

  // Erases pixels from the blur mask canvas
  const eraseBlurOnMask = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    const mask = blurMaskCanvasRef.current;
    if (!mask) return;
    const ctx = mask.getContext("2d");
    if (!ctx) return;

    const strokeWidth = brushRadiusRef.current * 4; // match size of blur strokes
    ctx.strokeStyle = "rgba(0,0,0,1)";
    ctx.fillStyle = "rgba(0,0,0,1)";
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.globalCompositeOperation = "destination-out";

    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(to.x, to.y, strokeWidth / 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = "source-over";
  };

  // Map mouse coordinate relative to canvas container
  const getPointerPosFromWrapper = (e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * fitDimsRef.current.width,
      y: ((e.clientY - rect.top) / rect.height) * fitDimsRef.current.height
    };
  };

  const handleEraserPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeBrushRef.current !== "eraser") return;
    isEraserDrawing.current = true;
    const pos = getPointerPosFromWrapper(e);
    lastEraserPoint.current = pos;
    eraseBlurOnMask(pos, pos);
    renderBlurComposite();
  };

  const handleEraserPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isEraserDrawing.current || activeBrushRef.current !== "eraser") return;
    const pos = getPointerPosFromWrapper(e);
    if (lastEraserPoint.current) {
      eraseBlurOnMask(lastEraserPoint.current, pos);
      renderBlurComposite();
    }
    lastEraserPoint.current = pos;
  };

  const handleEraserPointerUp = () => {
    isEraserDrawing.current = false;
    lastEraserPoint.current = null;
  };

  // Initialize blur buffer when entering draw mode or when image changes
  useEffect(() => {
    if (activeTab === "draw") {
      // Small delay to ensure refs are mounted
      const timer = setTimeout(() => {
        // Init mask canvas
        const mask = blurMaskCanvasRef.current;
        if (mask) {
          mask.width = fitDims.width;
          mask.height = fitDims.height;
        }
        // Init visible canvas
        const visible = blurVisibleCanvasRef.current;
        if (visible) {
          visible.width = fitDims.width;
          visible.height = fitDims.height;
        }
        initBlurBuffer();

        // If we have existing blur mask data, pre-paint it onto the mask canvas
        if (blurMaskData && mask) {
          const img = new Image();
          img.onload = () => {
            const ctx = mask.getContext("2d");
            if (ctx) {
              ctx.drawImage(img, 0, 0, mask.width, mask.height);
              renderBlurComposite();
            }
          };
          img.src = blurMaskData;
        }
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [activeTab, currentIndex, fitDims.width, fitDims.height]);




  // Apply Crops
  const applyCrop = () => {
    if (cropperRef.current) {
      const croppedCanvas = (cropperRef.current as any).getCanvas();
      if (croppedCanvas) {
        const croppedBase64 = croppedCanvas.toDataURL("image/jpeg", 0.9);
        
        const newState: HistoryState = {
          croppedImageSrc: croppedBase64,
          doodleData: doodleData,
          blurMaskData: blurMaskData,
          strokes: strokes,
        };

        const newHistory = historyList.slice(0, historyIndex + 1);
        setHistoryList([...newHistory, newState]);
        setHistoryIndex(newHistory.length);

        setCroppedImageSrc(croppedBase64);
        setActiveTab("main");
      }
    }
  };

  // Apply Doodles
  const applyDraw = async () => {
    // 1. Export blur mask from standalone canvas system
    let blurMaskBase64 = "";
    const mask = blurMaskCanvasRef.current;
    if (mask) {
      const maskCtx = mask.getContext("2d");
      if (maskCtx) {
        // Check if mask has any painted pixels
        const imageData = maskCtx.getImageData(0, 0, mask.width, mask.height);
        const hasContent = imageData.data.some((v, i) => i % 4 === 3 && v > 0); // check alpha channel
        if (hasContent) {
          blurMaskBase64 = mask.toDataURL("image/png");
        }
      }
    }

    // 2. Export pen/highlighter drawings directly from our custom canvas
    let standardBase64 = "";
    if (doodleCanvasRef.current && strokes.length > 0) {
      try {
        standardBase64 = doodleCanvasRef.current.toDataURL("image/png");
      } catch (err) {
        console.error("Failed to export drawings from native canvas:", err);
      }
    }

    // 3. If nothing was drawn at all
    if (!standardBase64 && !blurMaskBase64) {
      const newState: HistoryState = {
        croppedImageSrc: croppedImageSrc,
        doodleData: "",
        blurMaskData: "",
        strokes: []
      };

      const newHistory = historyList.slice(0, historyIndex + 1);
      setHistoryList([...newHistory, newState]);
      setHistoryIndex(newHistory.length);

      setDoodleData("");
      setBlurMaskData("");
      setStrokes([]);
      setBlurPreviewDataUrl("");
      setActiveTab("main");
      return;
    }

    // 4. Save state
    const newState: HistoryState = {
      croppedImageSrc: croppedImageSrc,
      doodleData: standardBase64,
      blurMaskData: blurMaskBase64,
      strokes: strokes
    };

    const newHistory = historyList.slice(0, historyIndex + 1);
    setHistoryList([...newHistory, newState]);
    setHistoryIndex(newHistory.length);

    setDoodleData(standardBase64);
    setBlurMaskData(blurMaskBase64);
    
    setActiveTab("main");
  };

  // Undo/Redo History loaders
  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevIdx = historyIndex - 1;
      const state = historyList[prevIdx];
      setHistoryIndex(prevIdx);
      setCroppedImageSrc(state.croppedImageSrc);
      setDoodleData(state.doodleData);
      setBlurMaskData(state.blurMaskData);
      setStrokes(state.strokes || []);
    }
  };

  const handleRedo = () => {
    if (historyIndex < historyList.length - 1) {
      const nextIdx = historyIndex + 1;
      const state = historyList[nextIdx];
      setHistoryIndex(nextIdx);
      setCroppedImageSrc(state.croppedImageSrc);
      setDoodleData(state.doodleData);
      setBlurMaskData(state.blurMaskData);
      setStrokes(state.strokes || []);
    }
  };

  const handleReset = () => {
    if (isVideoFile(files[currentIndex])) return;
    (cropperRef.current as any)?.reset();
  };

  const handleSend = async () => {
    setIsProcessing(true);
    
    const compiledItems: { finalData: string | File; caption: string; viewOnce: boolean; expiresIn?: number; isGenericFile: boolean; isVideo: boolean; videoTrimRange?: [number, number]; videoQuality?: string }[] = [];

    for (let i = 0; i < files.length; i++) {
      const state = fileStates[i];
      const fileObj = files[i];

      let baseSrc = state?.croppedImageSrc || "";
      if (!baseSrc) {
        if (typeof fileObj === "string") {
          baseSrc = fileObj;
        } else {
          if (isVideoFile(fileObj) || isGenericFile(fileObj)) {
            // For video/file we will just pass the fileObj, no need to read it as string
          } else {
            baseSrc = await new Promise<string>((resolve) => {
              const r = new FileReader();
              r.onload = () => resolve(r.result as string);
              r.readAsDataURL(fileObj);
            });
          }
        }
      }

      if (isVideoFile(fileObj)) {
        let finalVideo: File = fileObj as File;
        if (fileObj instanceof File && state?.videoTrimRange && state.videoDuration) {
          const [start, end] = state.videoTrimRange;
          if (start > 0.1 || (state.videoDuration - end) > 0.5) {
            try {
              setProcessingText("Trimming video... 0%");
              const trimmedBlob = await trimVideoBlob(fileObj, start, end, (progress) => {
                setProcessingText(`Trimming video... ${progress}%`);
              });
              finalVideo = new File([trimmedBlob], fileObj.name || "trimmed_video.webm", {
                type: trimmedBlob.type || "video/webm"
              });
            } catch (err) {
              console.error("Client side video trimming failed, sending original video:", err);
            }
          }
        }

        compiledItems.push({
          finalData: finalVideo,
          caption: state?.caption || "",
          viewOnce: state?.expirationMode === "view_once",
          expiresIn: state?.expirationMode === "5s" ? 5 : state?.expirationMode === "10s" ? 10 : undefined,
          isGenericFile: false,
          isVideo: true,
          videoTrimRange: state?.videoTrimRange,
          videoQuality: state?.videoQuality,
        });
        continue;
      }

      if (isGenericFile(fileObj)) {
        compiledItems.push({
          finalData: fileObj instanceof File ? fileObj : baseSrc,
          caption: state?.caption || "",
          viewOnce: false,
          isGenericFile: true,
          isVideo: false
        });
        continue;
      }

      try {
        const baseImage = await createImg(baseSrc);
        const ow = baseImage.width;
        const oh = baseImage.height;

        const outputCanvas = document.createElement("canvas");
        outputCanvas.width = ow;
        outputCanvas.height = oh;

        const ctx = outputCanvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(baseImage, 0, 0);

          // Render blur mask if present
          const blurMask = state?.blurMaskData;
          if (blurMask) {
            try {
              const scaleRatio = ow / fitDims.width;
              const scaledBlur = Math.round(20 * scaleRatio);
              const maskImg = await createImg(blurMask);
              const blurComposite = renderBlurredComposite(baseImage, maskImg, ow, oh, scaledBlur);
              ctx.drawImage(blurComposite, 0, 0);
            } catch (blurErr) {
              console.error("Doodle blur composite failed:", blurErr);
            }
          }

          // Render pen / highlighter layer
          const drawings = state?.doodleData;
          if (drawings) {
            try {
              const doodleImage = await createImg(drawings);
              ctx.drawImage(doodleImage, 0, 0, ow, oh);
            } catch (drawErr) {
              console.error("Doodle composite failed:", drawErr);
            }
          }
        }

        const finalBase64 = outputCanvas.toDataURL("image/jpeg", 0.95);
        compiledItems.push({
          finalData: finalBase64,
          caption: state?.caption || "",
          viewOnce: state?.expirationMode === "view_once",
          expiresIn: state?.expirationMode === "5s" ? 5 : state?.expirationMode === "10s" ? 10 : undefined,
          isGenericFile: false,
          isVideo: false
        });
      } catch (err) {
        console.error("Compile batch failed for index:", i, err);
        compiledItems.push({
          finalData: baseSrc,
          caption: state?.caption || "",
          viewOnce: state?.expirationMode === "view_once",
          isGenericFile: false,
          isVideo: false
        });
      }
    }

    setIsProcessing(false);
    setProcessingText("");
    onSend(compiledItems);
  };

  if (!isOpen) return null;

  return (
    <div className="absolute inset-0 z-50 bg-background text-foreground flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-300 ease-out border-0">
      <style>{`
        /* Force tldraw canvas and container components to be fully transparent */
        .tl-container, 
        .tl-main, 
        .tl-canvas, 
        .tl-layer, 
        .tl-background-picker, 
        .tl-background,
        .tl-grid,
        .tl-grid-layer,
        .tl-canvas-background,
        svg.tl-svg-background {
          background: transparent !important;
          background-color: transparent !important;
          fill: transparent !important;
          stroke: transparent !important;
        }
        /* Hide tldraw unlicensed watermark */
        .tl-watermark_SEE-LICENSE, [class*="tl-watermark"], [data-testid="tl-watermark-unlicensed"] {
          display: none !important;
          opacity: 0 !important;
          pointer-events: none !important;
          visibility: hidden !important;
        }
        /* Custom range sliders styling */
        .brush-settings-slider {
          -webkit-appearance: none;
          appearance: none;
          background: #27272a;
          outline: none;
        }
        .brush-settings-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 12px;
          height: 12px;
          border-radius: 9999px;
          background: #ffffff;
          cursor: pointer;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.4);
          transition: transform 0.1s ease;
        }
        .brush-settings-slider::-webkit-slider-thumb:hover {
          transform: scale(1.2);
        }
        .brush-settings-slider::-moz-range-thumb {
          width: 12px;
          height: 12px;
          border-radius: 9999px;
          background: #ffffff;
          cursor: pointer;
          border: none;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.4);
          transition: transform 0.1s ease;
        }
        .brush-settings-slider::-moz-range-thumb:hover {
          transform: scale(1.2);
        }
        /* Hide scrollbars for tool lists */
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        /* Force custom cursor in draw mode */
        .draw-mode-active,
        .draw-mode-active * {
          cursor: inherit !important;
        }
        /* react-colorful overrides */
        .react-colorful-wrapper .react-colorful {
          width: 100% !important;
          height: 120px !important;
          border-radius: 12px !important;
        }
        .react-colorful__saturation {
          border-radius: 8px 8px 0 0 !important;
        }
        .react-colorful__hue {
          height: 14px !important;
          border-radius: 0 0 8px 8px !important;
        }
        .react-colorful__pointer {
          width: 16px !important;
          height: 16px !important;
          border: 2px solid var(--foreground) !important;
          box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4) !important;
        }
      `}</style>

      {/* Editor Title Bar - Visible in all views to keep layout static and prevent image resizing */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-border/20 shrink-0 bg-card text-card-foreground h-12 select-none">
        {activeTab === "main" ? (
          <button
            onClick={onClose}
            className="p-2 hover:bg-accent rounded-full text-muted-foreground hover:text-foreground transition-colors"
            title="Back"
          >
            <ArrowLeft className="size-5" />
          </button>
        ) : (
          /* Empty spacer to align title in center */
          <div className="w-9 h-9" />
        )}
        
        {/* Title indicating active mode */}
        <span className="text-[12px] font-bold tracking-wider uppercase text-muted-foreground select-none">
          {activeTab === "main" ? "Edit Photo" : activeTab === "crop" ? "Crop & Rotate" : "Draw & Blur"}
        </span>

        {/* Symmetrical spacer to balance centered title */}
        <div className="w-9 h-9" />
      </div>

      {/* Media Preview Container */}
      <div 
        ref={containerRef}
        onTouchStart={handleTouchStartAll}
        onTouchEnd={handleTouchEndAll}
        className="flex-1 relative flex items-center justify-center bg-muted/30 dark:bg-black/95 overflow-hidden w-full p-4 select-none"
      >
        {/* Desktop Chevron Navigation Arrows */}
        {activeTab === "main" && currentIndex > 0 && (
          <button
            onClick={() => goToIndex(currentIndex - 1)}
            className="absolute left-4 z-30 p-2 bg-black/40 hover:bg-black/60 hover:scale-110 active:scale-95 text-white rounded-full transition-all shadow-md"
          >
            <ChevronLeft className="size-6" />
          </button>
        )}
        
        {activeTab === "main" && currentIndex < files.length - 1 && (
          <button
            onClick={() => goToIndex(currentIndex + 1)}
            className="absolute right-4 z-30 p-2 bg-black/40 hover:bg-black/60 hover:scale-110 active:scale-95 text-white rounded-full transition-all shadow-md"
          >
            <ChevronRight className="size-6" />
          </button>
        )}

        {/* Color picker is now handled by react-colorful popover inside Doodle Toolbar */}

        {croppedImageSrc && (
          isCurrentGenericFile ? (
            <div className="flex flex-col items-center justify-center p-8 bg-zinc-900 rounded-xl shadow-lg border border-zinc-800">
              <FileIcon className="size-20 text-muted-foreground mb-4" />
              <span className="text-zinc-300 font-medium max-w-[250px] truncate text-center">
                {currentFile instanceof File ? currentFile.name : "Attachment"}
              </span>
              {currentFile instanceof File && (
                <span className="text-zinc-500 text-sm mt-1">
                  {(currentFile.size / 1024 / 1024).toFixed(2)} MB
                </span>
              )}
            </div>
          ) : isCurrentVideo ? (
            <div className="relative w-full h-full max-w-2xl mx-auto flex items-center justify-center">
              {/* Hidden video element styled off-screen to prevent browsers from pausing seek/loading operations */}
              <video 
                ref={hiddenVideoRef} 
                src={croppedImageSrc} 
                style={{ position: 'absolute', opacity: 0, width: '1px', height: '1px', pointerEvents: 'none', top: '-9999px', left: '-9999px' }}
                muted 
                crossOrigin="anonymous" 
                playsInline
                onLoadedMetadata={(e) => {
                  const dur = e.currentTarget.duration;
                  setVideoDuration(dur);
                  if (videoTrimRange[1] === 0) {
                    setVideoTrimRange([0, dur]);
                  }
                  
                  const hiddenVideo = e.currentTarget;
                  
                  setIsGeneratingThumbnails(true);
                  const totalThumbnailsCount = 16; // Number of images to fill the slider bar width
                  const capturedList: string[] = [];
                  
                  const canvas = document.createElement('canvas');
                  const ctx = canvas.getContext('2d');
                  
                  const intervalPoints: number[] = [];
                  for (let i = 0; i < totalThumbnailsCount; i++) {
                    intervalPoints.push((dur / totalThumbnailsCount) * i);
                  }
                  
                  // We run this async so it doesn't block the UI
                  (async () => {
                    for (const timeStamp of intervalPoints) {
                      await new Promise<void>((resolve) => {
                        hiddenVideo.currentTime = timeStamp;
                        const onSeeked = () => {
                          if (ctx) {
                            canvas.height = 120;
                            canvas.width = (120 * hiddenVideo.videoWidth) / hiddenVideo.videoHeight;
                            ctx.drawImage(hiddenVideo, 0, 0, canvas.width, canvas.height);
                            capturedList.push(canvas.toDataURL('image/jpeg', 0.6));
                          }
                          hiddenVideo.removeEventListener('seeked', onSeeked);
                          resolve();
                        };
                        hiddenVideo.addEventListener('seeked', onSeeked);
                      });
                    }
                    setVideoThumbnails(capturedList);
                    setIsGeneratingThumbnails(false);
                  })();
                }}
              />

              <div className="relative max-h-full aspect-video bg-neutral-950 rounded-none overflow-hidden shadow-2xl flex items-center justify-center">
                <video
                  ref={activeVideoRef}
                  src={croppedImageSrc}
                  controls
                  playsInline
                  className="max-h-full max-w-full object-contain transform-gpu"
                />
              </div>
            </div>
          ) : activeTab === "main" ? (
            <div 
              className="relative transition-all duration-100 ease-out shadow-lg overflow-hidden rounded-none" 
              style={{ 
                width: `${fitDims.width}px`, 
                height: `${fitDims.height}px`
              }}
            >
              {/* 1. Sharp photo background */}
              <img
                src={croppedImageSrc}
                alt="editor base preview"
                className="absolute inset-0 select-none pointer-events-none w-full h-full"
                style={{ objectFit: "fill" }}
              />

              {/* 2. Blurred mask overlay — canvas-rendered composite, identical to final output */}
              {blurPreviewDataUrl && (
                <img
                  src={blurPreviewDataUrl}
                  alt="editor blur overlay"
                  className="absolute inset-0 select-none pointer-events-none w-full h-full z-5"
                  style={{ objectFit: "fill" }}
                />
              )}
              
              {/* 3. Solid doodles overlay */}
              {doodleData && (
                <img
                  src={doodleData}
                  alt="editor doodle overlay"
                  className="absolute inset-0 pointer-events-none z-10 w-full h-full bg-transparent"
                  style={{ objectFit: "fill" }}
                />
              )}
            </div>
          ) : activeTab === "crop" ? (
            <div className="absolute inset-0 w-full h-full p-4 flex items-center justify-center">
              <Cropper
                ref={cropperRef}
                src={historyList[historyIndex]?.croppedImageSrc}
                className="w-full h-full"
                stencilProps={{
                  grid: true
                }}
              />
            </div>
          ) : (
            /* Doodle Canvas - Tldraw Board bounded EXACTLY to fitDims, camera fully locked */
            <div 
              className="relative shadow-lg overflow-hidden draw-mode-active rounded-none"
              style={{ 
                width: `${fitDims.width}px`, 
                height: `${fitDims.height}px`,
                cursor: getCustomCursor()
              }}
            >
              {/* 1. Base image background */}
              <img
                ref={baseImageEl}
                src={croppedImageSrc}
                alt="draw background"
                className="absolute inset-0 select-none pointer-events-none w-full h-full opacity-100"
                style={{ objectFit: "fill" }}
              />

              {/* 2. Real-time Live Blur Canvas overlay (visible blurred result) */}
              <canvas
                ref={blurVisibleCanvasRef}
                className="absolute inset-0 pointer-events-none w-full h-full bg-transparent"
                style={{ zIndex: 5 }}
                width={fitDims.width}
                height={fitDims.height}
              />

              {/* Hidden: Pre-blurred buffer canvas (never visible) */}
              <canvas
                ref={blurBufferCanvasRef}
                style={{ display: "none" }}
                width={fitDims.width}
                height={fitDims.height}
              />

              {/* Hidden: Mask canvas tracking brush strokes (never visible) */}
              <canvas
                ref={blurMaskCanvasRef}
                style={{ display: "none" }}
                width={fitDims.width}
                height={fitDims.height}
              />

              {/* 3. Custom Doodle Canvas for pen/highlighter/eraser strokes */}
              <canvas
                ref={doodleCanvasRef}
                className="absolute inset-0 bg-transparent"
                style={{ 
                  zIndex: activeBrush === "blur" ? 8 : 10,
                  touchAction: "none"
                }}
                width={fitDims.width}
                height={fitDims.height}
                onPointerDown={handleDoodlePointerDown}
                onPointerMove={handleDoodlePointerMove}
                onPointerUp={handleDoodlePointerUp}
                onPointerCancel={handleDoodlePointerUp}
              />

              {/* 4. Blur interaction canvas - sits ON TOP when blur is active to capture pointer events */}
              {activeBrush === "blur" && (
                <canvas
                  ref={blurInteractionRef}
                  className="absolute inset-0 w-full h-full"
                  style={{ zIndex: 20, cursor: "crosshair", touchAction: "none", background: "transparent" }}
                  width={fitDims.width}
                  height={fitDims.height}
                  onPointerDown={handleBlurPointerDown}
                  onPointerMove={handleBlurPointerMove}
                  onPointerUp={handleBlurPointerUp}
                  onPointerCancel={handleBlurPointerUp}
                />
              )}
            </div>
          )
        )}
      </div>
      {/* BOTTOM CONTROLS WRAPPER */}
      <div className="min-h-[200px] h-auto shrink-0 bg-card border-t border-border/20 flex flex-col justify-between p-4 z-20 select-none">
        {activeTab === "main" ? (
          isCurrentVideo ? (
            <div className="flex-1 flex flex-col gap-3.5 h-full justify-between animate-in fade-in duration-200">
              {/* Row 1: Duration Labels & Filmstrip Slider */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-[11px] font-mono font-semibold text-muted-foreground px-1">
                  <span>Start: <span className="text-foreground">{formatVideoTime(videoTrimRange[0])}</span></span>
                  <span>End: <span className="text-foreground">{formatVideoTime(videoTrimRange[1])}</span></span>
                </div>
                
                {/* Filmstrip Slider Container */}
                <div className="relative h-12 w-full rounded-none overflow-hidden bg-zinc-900 flex">
                  {isGeneratingThumbnails && (
                    <div className="absolute inset-0 flex items-center justify-center text-[11px] text-zinc-500 bg-zinc-950/80 z-10 font-bold uppercase tracking-wider">
                      Generating frames...
                    </div>
                  )}
                  
                  {/* Extracted frame snapshots behind the slider */}
                  {videoThumbnails.map((src, idx) => (
                    <img 
                      key={idx} 
                      src={src} 
                      alt="frame" 
                      className="h-full flex-1 object-cover pointer-events-none opacity-100 transition-opacity duration-300"
                    />
                  ))}
                  
                  <div className="absolute inset-0 px-2 flex items-center z-20">
                    <Slider
                      range
                      min={0}
                      max={videoDuration || 100}
                      step={0.1}
                      value={videoTrimRange[1] === 0 ? [0, videoDuration || 100] : videoTrimRange}
                      onChange={(val) => {
                        const newRange = val as [number, number];
                        setVideoTrimRange(newRange);
                        if (activeVideoRef.current && Math.abs(activeVideoRef.current.currentTime - newRange[0]) > 0.5) {
                           activeVideoRef.current.currentTime = newRange[0];
                        }
                      }}
                      trackStyle={[{ backgroundColor: 'transparent' }]}
                      handleRender={(node, info) => {
                        return React.cloneElement(node, {
                          style: {
                            ...node.props.style,
                            backgroundColor: '#0284c7', 
                            border: '1.5px solid #ffffff', 
                            width: '12px', 
                            height: '48px', 
                            borderRadius: '0px', 
                            top: '50%', 
                            transform: `${node.props.style?.transform || ''} translateY(-50%)`, 
                            marginTop: '0px', 
                            opacity: 1, 
                            boxShadow: '0 0 6px rgba(0,0,0,0.6)', 
                            cursor: 'ew-resize',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            outline: 'none'
                          },
                          children: (
                            <div className="flex flex-col gap-0.5 pointer-events-none items-center justify-center w-full">
                              <div className="w-[1.5px] h-3.5 bg-white/90" />
                              <div className="w-[1.5px] h-3.5 bg-white/90" />
                            </div>
                          )
                        });
                      }}
                      railStyle={{ backgroundColor: 'transparent' }}
                    />
                  </div>
                </div>
              </div>

              {/* Row 2: Quality & Expiration Timer */}
              <div className="flex items-center justify-between gap-4">
                {/* Quality Toggle */}
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                    <Video className="size-3 text-muted-foreground" />
                    Quality
                  </span>
                  <div className="flex bg-muted rounded-xl p-0.5">
                    <button
                      onClick={() => setVideoQuality("compressed")}
                      className={cn(
                        "px-2.5 py-0.5 text-[10.5px] font-extrabold rounded-lg transition-all cursor-pointer leading-normal flex items-center gap-1",
                        videoQuality === "compressed" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Sliders className="size-3" />
                      720p
                    </button>
                    <button
                      onClick={() => setVideoQuality("original")}
                      className={cn(
                        "px-2.5 py-0.5 text-[10.5px] font-extrabold rounded-lg transition-all cursor-pointer leading-normal flex items-center gap-1",
                        videoQuality === "original" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Video className="size-3" />
                      Original
                    </button>
                  </div>
                </div>

                {/* Expiration Timer button */}
                <button
                  type="button"
                  onClick={() => setExpirationMode(expirationMode === "normal" ? "view_once" : "normal")}
                  className={cn(
                    "px-3 py-1 rounded-xl text-[11.5px] font-bold transition-all select-none cursor-pointer flex items-center gap-1.5 shadow-xs border",
                    expirationMode === "view_once"
                      ? "bg-rose-500 hover:bg-rose-600 border-rose-400 text-white hover:scale-105 active:scale-95"
                      : "bg-background hover:bg-accent border-border/80 text-muted-foreground hover:text-foreground"
                  )}
                >
                  {expirationMode === "view_once" ? (
                    <EyeOff className="size-3.5" />
                  ) : (
                    <Eye className="size-3.5" />
                  )}
                  <span>View Once</span>
                </button>
              </div>

              {/* Row 3: Caption Input */}
              <ExpandingCaptionInput
                value={caption}
                onChange={setCaption}
                placeholder="Add a caption..."
              />

              {/* Row 4: Actions */}
              <div className="flex items-center justify-between pt-1">
                <button
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl hover:bg-accent text-[13px] font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                {files.length > 1 && (
                  <span className="text-[11.5px] font-extrabold text-muted-foreground/60 leading-normal select-none">
                    {currentIndex + 1} of {files.length}
                  </span>
                )}
                <button
                  onClick={handleSend}
                  disabled={isProcessing}
                  className="flex items-center gap-1.5 px-6 py-2 bg-[#2481cc] hover:bg-[#2481cc]/95 text-white text-[13px] font-bold rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Check className="size-4" />
                  <span>{isProcessing ? (processingText || "Sending...") : "Send"}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between h-full">
              {/* Row 1: Crop/Draw & Timer */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {!isCurrentVideo && !isCurrentGenericFile && (
                    <>
                      <button
                        onClick={() => setActiveTab("crop")}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-background border border-border/80 hover:bg-accent text-[12px] font-bold text-foreground transition-all hover:scale-105 active:scale-95 shadow-xs cursor-pointer"
                      >
                        <Sliders className="size-3.5" />
                        <span>Crop</span>
                      </button>
                      
                      <button
                        onClick={() => setActiveTab("draw")}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-background border border-border/80 hover:bg-accent text-[12px] font-bold text-foreground transition-all hover:scale-105 active:scale-95 shadow-xs cursor-pointer"
                      >
                        <Pencil className="size-3.5 text-[#2481cc]" />
                        <span>Draw</span>
                      </button>
                    </>
                  )}
                </div>

                {/* Expiration Timer button */}
                <button
                  type="button"
                  onClick={() => setExpirationMode(expirationMode === "normal" ? "view_once" : "normal")}
                  className={cn(
                    "px-3 py-1 rounded-xl text-[11.5px] font-bold transition-all select-none cursor-pointer flex items-center gap-1.5 shadow-xs border",
                    expirationMode === "view_once"
                      ? "bg-rose-500 hover:bg-rose-600 border-rose-400 text-white hover:scale-105 active:scale-95"
                      : "bg-background hover:bg-accent border-border/80 text-muted-foreground hover:text-foreground"
                  )}
                >
                  {expirationMode === "view_once" ? (
                    <EyeOff className="size-3.5" />
                  ) : (
                    <Eye className="size-3.5" />
                  )}
                  <span>View Once</span>
                </button>
              </div>

              {/* Row 2: Caption Input */}
              <ExpandingCaptionInput
                value={caption}
                onChange={setCaption}
                placeholder="Add a caption..."
              />

              {/* Row 3: Cancel & Send Actions */}
              <div className="flex items-center justify-between pt-1">
                <button
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl hover:bg-accent text-[13px] font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                {files.length > 1 && (
                  <span className="text-[11.5px] font-extrabold text-muted-foreground/60 leading-normal select-none">
                    {currentIndex + 1} of {files.length}
                  </span>
                )}
                <button
                  onClick={handleSend}
                  disabled={isProcessing}
                  className="flex items-center gap-1.5 px-6 py-2 bg-[#2481cc] hover:bg-[#2481cc]/95 text-white text-[13px] font-bold rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Check className="size-4" />
                  <span>{isProcessing ? (processingText || "Sending...") : "Send"}</span>
                </button>
              </div>
            </div>
          )
        ) : activeTab === "crop" ? (
          <div className="flex-1 flex flex-col justify-end h-full">
            {/* Single Row: Crop Actions aligned bottom */}
            <div className="flex items-center justify-between pt-1 w-full animate-in fade-in duration-200">
              <button
                onClick={() => setActiveTab("main")}
                className="px-4 py-2 rounded-xl hover:bg-accent text-[13px] font-bold text-muted-foreground hover:text-foreground transition-colors select-none cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleReset}
                className="px-4 py-2 rounded-xl hover:bg-accent text-[13px] font-extrabold text-[#2481cc] hover:text-[#2481cc]/90 transition-colors select-none cursor-pointer"
              >
                Reset
              </button>
              <button
                onClick={applyCrop}
                className="flex items-center gap-1.5 px-6 py-2 bg-[#2481cc] hover:bg-[#2481cc]/95 text-white text-[13px] font-bold rounded-xl transition-colors select-none cursor-pointer"
              >
                <Check className="size-4" />
                <span>Apply</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col justify-between h-full">
            {/* Row 1: Brush Settings Sliders */}
            <div className="flex flex-col gap-2 max-w-md mx-auto w-full">
              {/* Size Slider */}
              <div className="flex items-center gap-3">
                <span className="text-[11px] font-bold text-muted-foreground w-14 select-none">Size</span>
                <input
                  type="range"
                  min={1}
                  max={15}
                  value={brushRadius}
                  onChange={(e) => setBrushRadius(parseInt(e.target.value))}
                  className="flex-1 h-1 cursor-pointer accent-[#2481cc] bg-muted-foreground/20 rounded-full appearance-none brush-settings-slider"
                />
                <span className="text-[11px] font-bold text-muted-foreground w-6 text-right select-none tabular-nums">{brushRadius}</span>
              </div>

              {/* Opacity Slider */}
              {activeBrush !== "blur" && activeBrush !== "eraser" && (
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-bold text-muted-foreground w-14 select-none">Opacity</span>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={Math.round(brushOpacity * 100)}
                    onChange={(e) => setBrushOpacity(parseInt(e.target.value) / 100)}
                    className="flex-1 h-1 cursor-pointer accent-[#2481cc] bg-muted-foreground/20 rounded-full appearance-none brush-settings-slider"
                  />
                  <span className="text-[11px] font-bold text-muted-foreground w-8 text-right select-none tabular-nums">
                    {Math.round(brushOpacity * 100)}%
                  </span>
                </div>
              )}
            </div>

            {/* Row 2: Brush Selection Toolbar */}
            <div className="flex items-center justify-center gap-6 max-w-md mx-auto w-full relative h-10">
              {/* Undo */}
              <button
                onClick={() => setStrokes(prev => prev.slice(0, -1))}
                title="Undo Last Stroke"
                className="absolute left-0 p-2 hover:bg-accent rounded-full text-muted-foreground hover:text-foreground transition-colors shrink-0 cursor-pointer"
              >
                <Undo className="size-4.5" />
              </button>

              {/* Brushes Selection list */}
              <div className="flex items-center gap-1.5 bg-muted p-1 rounded-xl border border-border/40 shadow-inner">
                {([
                  { id: "pen", label: "Pen", icon: Pencil },
                  { id: "blur", label: "Blur", icon: Droplet },
                  { id: "eraser", label: "Eraser", icon: Eraser }
                ] as const).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => {
                      setActiveBrush(id);
                      if (id === "blur" || id === "eraser") {
                        setShowColorPicker(false);
                      }
                    }}
                    title={label}
                    className={cn(
                      "px-4 py-1.5 rounded-lg transition-all select-none flex items-center justify-center shrink-0 hover:scale-105 active:scale-95 cursor-pointer",
                      activeBrush === id
                        ? "bg-[#2481cc] text-white shadow-sm"
                        : "text-muted-foreground hover:text-foreground hover:bg-background/80"
                    )}
                  >
                    <Icon className="size-4" />
                  </button>
                ))}
              </div>

              {/* Color Picker Trigger */}
              {activeBrush === "pen" && (
                <button
                  onClick={() => setShowColorPicker(!showColorPicker)}
                  className="absolute right-0 p-1 rounded-full transition-all hover:scale-110 active:scale-90 bg-muted border border-border/40 shadow-sm cursor-pointer"
                  title="Choose Color"
                >
                  <div 
                    className="size-6.5 rounded-full border-2 border-border/60 shadow-xs"
                    style={{ backgroundColor: brushColor }}
                  />
                </button>
              )}

              {/* Floating Color Picker Popover */}
              {showColorPicker && activeBrush === "pen" && (
                <>
                  <div 
                    className="fixed inset-0 z-30 bg-transparent" 
                    onClick={() => setShowColorPicker(false)}
                  />
                  <div className="absolute bottom-14 right-0 z-45 bg-card/95 border border-border/40 p-3.5 rounded-2xl shadow-2xl backdrop-blur-md animate-in zoom-in-95 duration-100 flex flex-col gap-2.5 w-48 select-none">
                    <div className="flex items-center justify-between px-0.5">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider">Color Palette</span>
                      <button 
                        onClick={() => setShowColorPicker(false)} 
                        className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                    
                    <div className="react-colorful-wrapper select-none">
                      <HexColorPicker color={brushColor} onChange={setBrushColor} />
                    </div>

                    <input
                      type="text"
                      value={brushColor.toUpperCase()}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val.startsWith("#") && val.length <= 7) {
                          setBrushColor(val);
                        } else if (!val.startsWith("#") && val.length <= 6) {
                          setBrushColor("#" + val);
                        }
                      }}
                      className="w-full bg-background border border-border/60 rounded-lg px-2 py-1 text-[10px] font-mono text-center text-foreground focus:outline-none focus:border-primary uppercase"
                    />
                  </div>
                </>
              )}
            </div>

            {/* Row 3: Action Buttons */}
            <div className="flex items-center justify-between pt-1 w-full animate-in fade-in duration-200">
              <button
                onClick={() => setActiveTab("main")}
                className="px-4 py-2 rounded-xl hover:bg-accent text-[13px] font-bold text-muted-foreground hover:text-foreground transition-colors select-none cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setStrokes([]);
                  const mask = blurMaskCanvasRef.current;
                  if (mask) {
                    const ctx = mask.getContext("2d");
                    if (ctx) ctx.clearRect(0, 0, mask.width, mask.height);
                  }
                  const visible = blurVisibleCanvasRef.current;
                  if (visible) {
                    const ctx = visible.getContext("2d");
                    if (ctx) ctx.clearRect(0, 0, visible.width, visible.height);
                  }
                }}
                className="px-4 py-2 rounded-xl hover:bg-accent text-[13px] font-extrabold text-[#2481cc] hover:text-[#2481cc]/90 transition-colors select-none cursor-pointer"
              >
                Clear
              </button>
              <button
                onClick={applyDraw}
                className="flex items-center gap-1.5 px-6 py-2 bg-[#2481cc] hover:bg-[#2481cc]/95 text-white text-[13px] font-bold rounded-xl transition-colors select-none cursor-pointer"
              >
                <Check className="size-4" />
                <span>Apply</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

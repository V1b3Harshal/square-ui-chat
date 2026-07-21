const fs = require('fs');

// 1. Rewrite components/chat/attachment-drawer.tsx
const attachmentDrawerContent = `import React from "react";
import { Image, Camera, FileText, MapPin, User, X } from "lucide-react";

interface AttachmentDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectGallery: () => void;
  onSelectCamera: () => void;
  onSelectFile: () => void;
  onSelectLocation: () => void;
  onSelectContact: () => void;
}

export function AttachmentDrawer({
  isOpen,
  onClose,
  onSelectGallery,
  onSelectCamera,
  onSelectFile,
  onSelectLocation,
  onSelectContact,
}: AttachmentDrawerProps) {
  if (!isOpen) return null;

  return (
    <>
      {/* Dim overlay backdrop */}
      <div 
        className="fixed inset-0 bg-black/40 backdrop-blur-xs z-40 animate-in fade-in duration-200" 
        onClick={onClose}
      />
      
      {/* Sliding Bottom Sheet */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[400px] bg-white dark:bg-[#182533] border-t border-black/[0.05] dark:border-zinc-800 rounded-t-[28px] p-5 shadow-[0_-8px_32px_rgba(0,0,0,0.15)] z-50 animate-in slide-in-from-bottom duration-300 ease-out">
        {/* Drag Handle Indicator */}
        <div className="w-10 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-full mx-auto mb-4" />
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-black/[0.03] dark:border-zinc-800/50">
          <span className="text-[12px] font-bold text-muted-foreground uppercase tracking-wider">Share Media</span>
          <button
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-muted/80 rounded-full text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="size-4.5" />
          </button>
        </div>

        {/* Grid of Actions */}
        <div className="flex justify-around items-center w-full pt-1 pb-1 px-1">
          {/* Gallery */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectGallery();
            }}
            className="flex flex-col items-center gap-1 hover:opacity-90 active:scale-95 transition-all text-center w-14 shrink-0"
          >
            <div className="w-11 h-11 rounded-full bg-[#8e44ad] flex items-center justify-center text-white shadow-md">
              <Image className="size-5.5" />
            </div>
            <span className="text-[11px] font-semibold text-foreground tracking-tight">Gallery</span>
          </button>

          {/* Camera */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectCamera();
            }}
            className="flex flex-col items-center gap-1 hover:opacity-90 active:scale-95 transition-all text-center w-14 shrink-0"
          >
            <div className="w-11 h-11 rounded-full bg-[#e74c3c] flex items-center justify-center text-white shadow-md">
              <Camera className="size-5.5" />
            </div>
            <span className="text-[11px] font-semibold text-foreground tracking-tight">Camera</span>
          </button>

          {/* File */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectFile();
            }}
            className="flex flex-col items-center gap-1 hover:opacity-90 active:scale-95 transition-all text-center w-14 shrink-0"
          >
            <div className="w-11 h-11 rounded-full bg-[#3498db] flex items-center justify-center text-white shadow-md">
              <FileText className="size-5.5" />
            </div>
            <span className="text-[11px] font-semibold text-foreground tracking-tight">File</span>
          </button>

          {/* Location */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectLocation();
            }}
            className="flex flex-col items-center gap-1 hover:opacity-90 active:scale-95 transition-all text-center w-14 shrink-0"
          >
            <div className="w-11 h-11 rounded-full bg-[#2ecc71] flex items-center justify-center text-white shadow-md">
              <MapPin className="size-5.5" />
            </div>
            <span className="text-[11px] font-semibold text-foreground tracking-tight">Location</span>
          </button>

          {/* Contact */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectContact();
            }}
            className="flex flex-col items-center gap-1 hover:opacity-90 active:scale-95 transition-all text-center w-14 shrink-0"
          >
            <div className="w-11 h-11 rounded-full bg-[#e67e22] flex items-center justify-center text-white shadow-md">
              <User className="size-5.5" />
            </div>
            <span className="text-[11px] font-semibold text-foreground tracking-tight">Contact</span>
          </button>
        </div>
      </div>
    </>
  );
}
`;

fs.writeFileSync('components/chat/attachment-drawer.tsx', attachmentDrawerContent, 'utf8');
console.log("Updated components/chat/attachment-drawer.tsx");

// 2. Rewrite components/chat/media-editor-dialog.tsx to be a bottom sheet and remove shadcn dialog dependencies
const mediaEditorDialogContent = `import React, { useState, useEffect, useRef } from "react";
import { 
  RotateCw, 
  Crop, 
  Check, 
  X, 
  Undo, 
  Pencil, 
  Trash2
} from "lucide-react";
import { Cropper, CropperRef } from "react-advanced-cropper";
import "react-advanced-cropper/dist/style.css";
import CanvasDraw from "react-canvas-draw";
import { cn } from "@/lib/utils";

interface MediaEditorDialogProps {
  file: File | string | null;
  isOpen: boolean;
  onClose: () => void;
  onSend: (finalBase64: string, caption: string, viewOnce: boolean, expiresIn?: number) => void;
}

interface HistoryState {
  croppedImageSrc: string;
  doodleData: string;
  rotation: number;
  flipH: boolean;
  flipV: boolean;
}

// Custom mirror flips
const FlipHorizontalIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <line x1="12" y1="2" x2="12" y2="22" strokeDasharray="3 3" />
    <path d="M2 12l7-9v18Z" fill="currentColor" fillOpacity="0.1" />
    <path d="M22 12l-7-9v18Z" fill="currentColor" fillOpacity="0.1" />
  </svg>
);

const FlipVerticalIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <line x1="2" y1="12" x2="22" y2="12" strokeDasharray="3 3" />
    <path d="M12 2l-9 7h18Z" fill="currentColor" fillOpacity="0.1" />
    <path d="M12 22l-9-7h18Z" fill="currentColor" fillOpacity="0.1" />
  </svg>
);

const createImg = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", (error) => reject(error));
    image.setAttribute("crossOrigin", "anonymous");
    image.src = url;
  });

const rotateSize = (width: number, height: number, rotation: number) => {
  const rotRad = (rotation * Math.PI) / 180;
  return {
    width: Math.abs(Math.cos(rotRad) * width) + Math.abs(Math.sin(rotRad) * height),
    height: Math.abs(Math.sin(rotRad) * width) + Math.abs(Math.cos(rotRad) * height),
  };
};

export function MediaEditorDialog({ file, isOpen, onClose, onSend }: MediaEditorDialogProps) {
  const [imageSrc, setImageSrc] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"main" | "crop" | "draw">("main");

  // History states
  const [historyList, setHistoryList] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  // Active configurations
  const [croppedImageSrc, setCroppedImageSrc] = useState<string>("");
  const [doodleData, setDoodleData] = useState<string>('{"lines":[],"width":320,"height":320}');
  const [rotation, setRotation] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);

  // Crop controls
  const cropperRef = useRef<CropperRef>(null);
  const [aspectRatio, setAspectRatio] = useState<number | null>(null);

  // Drawing controls
  const canvasDrawRef = useRef<CanvasDraw | null>(null);
  const [brushColor, setBrushColor] = useState<string>("#ff3b30");
  const [brushRadius, setBrushRadius] = useState<number>(4);
  const [drawCanvasDims, setDrawCanvasDims] = useState<{ width: number; height: number }>({ width: 320, height: 320 });

  // Expiration settings
  const [caption, setCaption] = useState<string>("");
  const [expirationMode, setExpirationMode] = useState<"normal" | "view_once" | "5s" | "10s">("normal");
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);

  const isVideoFile = file instanceof File
    ? file.type.startsWith("video/")
    : typeof file === "string"
      ? file.startsWith("data:video/") || file.includes(".mp4") || file.includes(".webm")
      : false;

  // Load and reset on load
  useEffect(() => {
    if (!file) return;

    let active = true;
    if (typeof file === "string") {
      setImageSrc(file);
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (active && e.target?.result && typeof e.target.result === "string") {
          setImageSrc(e.target.result);
        }
      };
      reader.readAsDataURL(file);
    }

    setCaption("");
    setExpirationMode("normal");

    return () => {
      active = false;
    };
  }, [file]);

  // Set history
  useEffect(() => {
    if (imageSrc) {
      const initial: HistoryState = {
        croppedImageSrc: imageSrc,
        doodleData: '{"lines":[],"width":320,"height":320}',
        rotation: 0,
        flipH: false,
        flipV: false
      };
      setHistoryList([initial]);
      setHistoryIndex(0);
      setCroppedImageSrc(imageSrc);
      setDoodleData('{"lines":[],"width":320,"height":320}');
      setRotation(0);
      setFlipH(false);
      setFlipV(false);
      setActiveTab("main");
    }
  }, [imageSrc]);

  // Dimensions
  useEffect(() => {
    if (containerRef.current) {
      const w = containerRef.current.clientWidth || 320;
      const h = containerRef.current.clientHeight || 320;
      setDrawCanvasDims({ width: w, height: h });
    }
  }, [activeTab, rotation, flipH, flipV, isOpen]);

  // Apply Crops
  const applyCrop = () => {
    if (cropperRef.current) {
      const croppedCanvas = cropperRef.current.getCanvas();
      if (croppedCanvas) {
        const croppedBase64 = croppedCanvas.toDataURL("image/jpeg", 0.9);
        
        const newState: HistoryState = {
          croppedImageSrc: croppedBase64,
          doodleData: doodleData,
          rotation: rotation,
          flipH: flipH,
          flipV: flipV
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
  const applyDraw = () => {
    if (canvasDrawRef.current) {
      const drawingData = canvasDrawRef.current.getSaveData();

      const newState: HistoryState = {
        croppedImageSrc: croppedImageSrc,
        doodleData: drawingData,
        rotation: rotation,
        flipH: flipH,
        flipV: flipV
      };

      const newHistory = historyList.slice(0, historyIndex + 1);
      setHistoryList([...newHistory, newState]);
      setHistoryIndex(newHistory.length);

      setDoodleData(drawingData);
      setActiveTab("main");
    }
  };

  // History operations
  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevIdx = historyIndex - 1;
      const state = historyList[prevIdx];
      setHistoryIndex(prevIdx);
      setCroppedImageSrc(state.croppedImageSrc);
      setDoodleData(state.doodleData);
      setRotation(state.rotation);
      setFlipH(state.flipH);
      setFlipV(state.flipV);
    }
  };

  const handleRedo = () => {
    if (historyIndex < historyList.length - 1) {
      const nextIdx = historyIndex + 1;
      const state = historyList[nextIdx];
      setHistoryIndex(nextIdx);
      setCroppedImageSrc(state.croppedImageSrc);
      setDoodleData(state.doodleData);
      setRotation(state.rotation);
      setFlipH(state.flipH);
      setFlipV(state.flipV);
    }
  };

  const handleRotate = () => {
    if (isVideoFile) return;
    setRotation((prev) => (prev + 90) % 360);
  };

  const handleSend = async () => {
    if (!croppedImageSrc) return;
    setIsProcessing(true);

    const viewOnce = expirationMode !== "normal";
    let expiresIn: number | undefined = undefined;
    if (expirationMode === "5s") expiresIn = 5;
    else if (expirationMode === "10s") expiresIn = 10;

    if (isVideoFile) {
      setIsProcessing(false);
      onSend(imageSrc, caption, viewOnce, expiresIn);
      return;
    }

    try {
      const baseImage = await createImg(croppedImageSrc);
      const outputCanvas = document.createElement("canvas");
      
      const rotRad = (rotation * Math.PI) / 180;
      const { width: bBoxWidth, height: bBoxHeight } = rotateSize(
        baseImage.width,
        baseImage.height,
        rotation
      );

      outputCanvas.width = bBoxWidth;
      outputCanvas.height = bBoxHeight;

      const ctx = outputCanvas.getContext("2d");
      if (!ctx) {
        setIsProcessing(false);
        onSend(croppedImageSrc, caption, viewOnce, expiresIn);
        return;
      }

      ctx.translate(bBoxWidth / 2, bBoxHeight / 2);
      ctx.rotate(rotRad);
      ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      ctx.translate(-baseImage.width / 2, -baseImage.height / 2);
      ctx.drawImage(baseImage, 0, 0);

      // Scale drawings
      if (doodleData) {
        try {
          const parsed = JSON.parse(doodleData);
          if (parsed && parsed.lines && parsed.lines.length > 0) {
            const scaleX = outputCanvas.width / parsed.width;
            const scaleY = outputCanvas.height / parsed.height;

            parsed.lines.forEach((line: any) => {
              if (line.points.length < 2) return;
              ctx.beginPath();
              ctx.strokeStyle = line.brushColor;
              ctx.lineWidth = line.brushRadius * Math.max(scaleX, scaleY);
              ctx.lineCap = "round";
              ctx.lineJoin = "round";

              ctx.moveTo(line.points[0].x * scaleX, line.points[0].y * scaleY);
              for (let i = 1; i < line.points.length; i++) {
                ctx.lineTo(line.points[i].x * scaleX, line.points[i].y * scaleY);
              }
              ctx.stroke();
            });
          }
        } catch (e) {
          console.error("Doodle composite failed:", e);
        }
      }

      const finalBase64 = outputCanvas.toDataURL("image/jpeg", 0.95);
      setIsProcessing(false);
      onSend(finalBase64, caption, viewOnce, expiresIn);
    } catch (err) {
      console.error("[media-editor] Send compilation failed:", err);
      setIsProcessing(false);
      onSend(croppedImageSrc, caption, viewOnce, expiresIn);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Dim overlay backdrop */}
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-xs z-45 animate-in fade-in duration-200" 
        onClick={onClose}
      />
      
      {/* Bottom Sheet Card */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[400px] bg-zinc-950 border-t border-zinc-850 rounded-t-[28px] p-0 shadow-2xl z-50 animate-in slide-in-from-bottom duration-300 ease-out max-h-[92vh] flex flex-col overflow-hidden">
        {/* Drag handle */}
        <div className="w-10 h-1.5 bg-zinc-800 rounded-full mx-auto mt-3 mb-2 shrink-0" />
        
        {/* Editor Title Bar */}
        <div className="flex items-center justify-between px-4 pb-3 border-b border-zinc-900 shrink-0">
          <span className="text-[15px] font-bold text-zinc-200">
            {activeTab === "main" && (isVideoFile ? "Preview Video" : "Edit Photo")}
            {activeTab === "crop" && "Crop & Transform"}
            {activeTab === "draw" && "Doodle Sketch"}
          </span>

          {activeTab === "main" ? (
            <div className="flex items-center gap-1">
              <button
                onClick={handleUndo}
                disabled={historyIndex <= 0}
                className="p-1 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white disabled:opacity-25 transition-colors"
                title="Undo edit"
              >
                <Undo className="size-4" />
              </button>
              <button
                onClick={handleRedo}
                disabled={historyIndex >= historyList.length - 1}
                className="p-1 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white disabled:opacity-25 transition-colors"
                title="Redo edit"
              >
                <Undo className="size-4 -scale-x-100" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setActiveTab("main")}
              className="p-1 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-white transition-colors"
            >
              <X className="size-4.5" />
            </button>
          )}
        </div>

        {/* Media Preview / Editor Container */}
        <div 
          ref={containerRef}
          className="relative aspect-square flex items-center justify-center bg-black overflow-hidden min-h-[310px] w-full"
        >
          {imageSrc && (
            isVideoFile ? (
              <video
                src={imageSrc}
                controls
                playsInline
                className="max-w-full max-h-[290px] object-contain shadow-lg"
              />
            ) : activeTab === "main" ? (
              <div className="relative w-full h-full flex items-center justify-center">
                {croppedImageSrc && (
                  <img
                    src={croppedImageSrc}
                    alt="editor base preview"
                    className="absolute max-w-full max-h-full object-contain select-none pointer-events-none shadow-md rounded-none"
                    style={{
                      transform: `rotate(${rotation}deg) scale(${flipH ? -1 : 1}, ${flipV ? -1 : 1})`,
                      width: `${drawCanvasDims.width}px`,
                      height: `${drawCanvasDims.height}px`
                    }}
                  />
                )}
                
                {/* Doodles Overlay preview */}
                <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
                  <CanvasDraw
                    key={`preview-${historyIndex}`}
                    saveData={doodleData}
                    disabled={true}
                    canvasWidth={drawCanvasDims.width}
                    canvasHeight={drawCanvasDims.height}
                    backgroundColor="transparent"
                    hideGrid={true}
                    loadTimeOffset={0}
                    className="bg-transparent border-0 pointer-events-none"
                  />
                </div>
              </div>
            ) : activeTab === "crop" ? (
              <div className="absolute inset-0 w-full h-full">
                {historyIndex >= 0 && historyList[historyIndex]?.croppedImageSrc && (
                  <Cropper
                    ref={cropperRef}
                    src={historyList[historyIndex].croppedImageSrc}
                    className="w-full h-full"
                    stencilProps={{
                      aspectRatio: aspectRatio || undefined,
                      grid: true
                    }}
                    transitions={true}
                  />
                )}
              </div>
            ) : (
              <div className="relative w-full h-full flex items-center justify-center">
                {/* Backdrop base image inside drawing mode */}
                {croppedImageSrc && (
                  <img
                    src={croppedImageSrc}
                    alt="draw background"
                    className="absolute max-w-full max-h-full object-contain select-none pointer-events-none opacity-90 transition-all"
                    style={{
                      transform: `rotate(${rotation}deg) scale(${flipH ? -1 : 1}, ${flipV ? -1 : 1})`,
                      width: `${drawCanvasDims.width}px`,
                      height: `${drawCanvasDims.height}px`
                    }}
                  />
                )}
                
                {/* Realtime Canvas Draw Overlay */}
                <div className="absolute inset-0 z-10 flex items-center justify-center">
                  <CanvasDraw
                    ref={(canvas) => { canvasDrawRef.current = canvas; }}
                    brushColor={brushColor}
                    brushRadius={brushRadius}
                    canvasWidth={drawCanvasDims.width}
                    canvasHeight={drawCanvasDims.height}
                    backgroundColor="transparent"
                    hideGrid={true}
                    lazyRadius={2}
                    saveData={doodleData}
                    className="bg-transparent border-0"
                  />
                </div>
              </div>
            )
          )}
        </div>

        {/* Dynamic Toolbar (with inline, instant-selection timer) */}
        {activeTab === "main" && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 bg-zinc-900/30 border-t border-zinc-900 shrink-0">
            {/* Edit/Draw Buttons on the left */}
            <div className="flex items-center gap-2">
              {!isVideoFile && (
                <>
                  <button
                    onClick={() => setActiveTab("crop")}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 hover:bg-zinc-850 text-[12px] font-bold text-zinc-200 transition-all hover:scale-105 active:scale-95 shadow-xs"
                  >
                    <Crop className="size-3.5 text-[#2481cc]" />
                    <span>Crop</span>
                  </button>
                  
                  <button
                    onClick={() => setActiveTab("draw")}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 hover:bg-zinc-850 text-[12px] font-bold text-zinc-200 transition-all hover:scale-105 active:scale-95 shadow-xs"
                  >
                    <Pencil className="size-3.5 text-[#2481cc]" />
                    <span>Draw</span>
                  </button>
                </>
              )}
            </div>

            {/* Instant-selection Timer pills on the right */}
            <div className="flex items-center gap-1 bg-zinc-900/80 p-0.5 rounded-full border border-zinc-800 shrink-0">
              {([
                { mode: "normal", label: "Off" },
                { mode: "view_once", label: "1x" },
                { mode: "5s", label: "5s" },
                { mode: "10s", label: "10s" }
              ] as const).map(({ mode, label }) => (
                <button
                  key={mode}
                  onClick={() => setExpirationMode(mode)}
                  className={cn(
                    "px-2.5 py-0.5 rounded-full text-[11px] font-extrabold transition-all select-none leading-normal",
                    expirationMode === mode
                      ? mode === "normal"
                        ? "bg-zinc-800 text-zinc-100"
                        : "bg-amber-500 text-zinc-950"
                      : "text-zinc-500 hover:text-white"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {!isVideoFile && activeTab === "crop" && (
          <div className="flex items-center justify-between px-6 py-2.5 bg-zinc-900 border-t border-zinc-900 shrink-0">
            <div className="flex items-center gap-4">
              <button
                onClick={handleRotate}
                title="Rotate 90°"
                className="p-2 rounded-full hover:bg-zinc-800 text-zinc-300 hover:text-white transition-colors"
              >
                <RotateCw className="size-4" />
              </button>
              
              <button
                onClick={() => setFlipH((p) => !p)}
                title="Flip Horizontally"
                className={cn(
                  "p-2 rounded-full transition-colors",
                  flipH ? "bg-zinc-800 text-[#2481cc]" : "hover:bg-zinc-800 text-zinc-300 hover:text-white"
                )}
              >
                <FlipHorizontalIcon />
              </button>

              <button
                onClick={() => setFlipV((p) => !p)}
                title="Flip Vertically"
                className={cn(
                  "p-2 rounded-full transition-colors",
                  flipV ? "bg-zinc-800 text-[#2481cc]" : "hover:bg-zinc-800 text-zinc-300 hover:text-white"
                )}
              >
                <FlipVerticalIcon />
              </button>
            </div>

            <button
              onClick={() => setAspectRatio((r) => (r === 1 ? null : 1))}
              title="Toggle Square Aspect Ratio"
              className={cn(
                "p-2 rounded-full transition-colors",
                aspectRatio === 1 ? "bg-[#2481cc] text-white" : "hover:bg-zinc-800 text-zinc-300 hover:text-white"
              )}
            >
              <Crop className="size-4" />
            </button>
          </div>
        )}

        {!isVideoFile && activeTab === "draw" && (
          <div className="flex flex-col gap-2.5 px-4 py-2.5 bg-zinc-900 border-t border-zinc-900 shrink-0">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                {["#ff3b30", "#ff9500", "#4cd964", "#5ac8fa", "#007aff", "#5856d6", "#ffffff"].map((color) => (
                  <button
                    key={color}
                    onClick={() => setBrushColor(color)}
                    className={cn(
                      "size-5.5 rounded-full border border-zinc-950 transition-transform",
                      brushColor === color ? "scale-120 ring-1 ring-white/60" : "hover:scale-105"
                    )}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => canvasDrawRef.current?.undo()}
                  title="Undo Last Stroke"
                  className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-colors"
                >
                  <Undo className="size-4.5" />
                </button>
                <button
                  onClick={() => canvasDrawRef.current?.clear()}
                  title="Clear Canvas"
                  className="p-1.5 hover:bg-zinc-850 rounded-lg text-zinc-400 hover:text-destructive transition-colors"
                >
                  <Trash2 className="size-4.5" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Pencil className="size-3.5 text-zinc-400 shrink-0" />
              <input
                type="range"
                min={1}
                max={15}
                value={brushRadius}
                onChange={(e) => setBrushRadius(parseInt(e.target.value))}
                className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-[#2481cc]"
              />
              <span className="text-[10.5px] font-bold text-zinc-400 w-5 text-right">{brushRadius}px</span>
            </div>
          </div>
        )}

        {/* Footer Actions / Apply buttons */}
        <div className="p-4 bg-zinc-900 border-t border-zinc-900 flex flex-col gap-3 shrink-0">
          {activeTab === "main" ? (
            <>
              <input
                type="text"
                placeholder="Add a caption..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="w-full bg-zinc-800/80 border border-zinc-800 rounded-full px-4 py-2.5 text-[13px] text-white placeholder:text-zinc-500 focus:outline-none focus:border-zinc-700 transition-colors"
              />

              <div className="flex items-center justify-between pt-1">
                <button
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl hover:bg-zinc-800 text-[13px] font-bold text-zinc-400 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSend}
                  disabled={isProcessing}
                  className="flex items-center gap-1.5 px-6 py-2 bg-[#2481cc] hover:bg-[#2481cc]/95 text-white text-[13px] font-bold rounded-xl transition-colors disabled:opacity-50"
                >
                  <Check className="size-4" />
                  <span>{isProcessing ? "Processing..." : "Send"}</span>
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between pt-1">
              <button
                onClick={() => setActiveTab("main")}
                className="px-4 py-2 rounded-xl hover:bg-zinc-800 text-[13px] font-bold text-zinc-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={activeTab === "crop" ? applyCrop : applyDraw}
                className="flex items-center gap-1.5 px-6 py-2 bg-[#2481cc] hover:bg-[#2481cc]/95 text-white text-[13px] font-bold rounded-xl transition-colors"
              >
                <Check className="size-4" />
                <span>Apply</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
`;

fs.writeFileSync('components/chat/media-editor-dialog.tsx', mediaEditorDialogContent, 'utf8');
console.log("Updated components/chat/media-editor-dialog.tsx");

// 3. Edit components/chat/chat-conversation-view.tsx to move AttachmentDrawer
let viewCode = fs.readFileSync('components/chat/chat-conversation-view.tsx', 'utf8').replace(/\\r\\n/g, '\\n');

// 3a. Remove AttachmentDrawer from the input capsule wrapper
const drawerTarget = \`          <AttachmentDrawer
            isOpen={isAttachDrawerOpen}
            onClose={() => setIsAttachDrawerOpen(false)}
            onSelectGallery={() => fileInputRef.current?.click()}
            onSelectCamera={() => setIsVideoRecorderOpen(true)}
            onSelectFile={() => fileInputRef.current?.click()}
            onSelectLocation={handleShareLocation}
            onSelectContact={handleShareContact}
          />\`;

if (viewCode.includes(drawerTarget)) {
  viewCode = viewCode.replace(drawerTarget, '');
  console.log("Successfully removed AttachmentDrawer from input card container.");
} else {
  console.log("Could not find AttachmentDrawer in default container. Checking alternate content...");
}

// 3b. Mount AttachmentDrawer at the global viewport layer (next to MediaEditorDialog)
const editorTarget = \`      {/* Media Editor Dialog */}
      <MediaEditorDialog
        isOpen={isEditorOpen}
        file={editorFile}
        onClose={() => { setIsEditorOpen(false); setEditorFile(null); }}
        onSend={handleSendEditedMedia}
      />\`;

const editorReplacement = \`      {/* Media Editor Sheet */}
      <MediaEditorDialog
        isOpen={isEditorOpen}
        file={editorFile}
        onClose={() => { setIsEditorOpen(false); setEditorFile(null); }}
        onSend={handleSendEditedMedia}
      />

      {/* Attachment Bottom Sheet */}
      <AttachmentDrawer
        isOpen={isAttachDrawerOpen}
        onClose={() => setIsAttachDrawerOpen(false)}
        onSelectGallery={() => fileInputRef.current?.click()}
        onSelectCamera={() => setIsVideoRecorderOpen(true)}
        onSelectFile={() => fileInputRef.current?.click()}
        onSelectLocation={handleShareLocation}
        onSelectContact={handleShareContact}
      />\`;

if (viewCode.includes(editorTarget)) {
  viewCode = viewCode.replace(editorTarget, editorReplacement);
  console.log("Successfully mounted AttachmentDrawer to root conversation container.");
} else {
  console.log("Could not locate MediaEditorDialog in conversation layout.");
}

fs.writeFileSync('components/chat/chat-conversation-view.tsx', viewCode, 'utf8');
console.log("Updated components/chat/chat-conversation-view.tsx successfully.");

import React from "react";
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
      {/* Translucent overlay backdrop - no blur */}
      <div 
        className="absolute inset-0 bg-black/25 z-40 animate-in fade-in duration-150" 
        onClick={onClose}
      />
      
      {/* Sliding Bottom Sheet spanning full width of the parent chat viewport */}
      <div className="absolute bottom-0 left-0 right-0 w-full bg-white dark:bg-[#182533] border-t border-black/[0.06] dark:border-zinc-800 rounded-t-[28px] p-5 shadow-[0_-8px_32px_rgba(0,0,0,0.15)] z-50 animate-in slide-in-from-bottom duration-300 ease-out">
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

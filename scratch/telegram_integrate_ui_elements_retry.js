const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Replace handleFileChange definition
const targetFileChange = `  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Reset input so same file can be re-selected
    e.target.value = "";
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (onImageChange) onImageChange(ev.target?.result as string);
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 50);
    };
    reader.readAsDataURL(file);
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
  console.log("handleFileChange updated successfully!");
} else {
  console.error("Target handleFileChange not found!");
}

// 2. Replace paperclip container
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
                  title="Attach file"
                >
                  <PaperclipIcon className="size-5" />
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
                  title="Attach file"
                >
                  <PaperclipIcon className="size-5" />
                </button>
              </div>
            )}`;

if (content.includes(targetPaperclip)) {
  content = content.replace(targetPaperclip, replacementPaperclip);
  console.log("Paperclip container updated successfully!");
} else {
  console.error("Target paperclip container not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Integration fixes complete!");

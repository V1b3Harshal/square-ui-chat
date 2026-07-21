const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Remove AttachmentDrawer from the paperclip button block
const targetPaperclipBlock = `                <AttachmentDrawer
                  isOpen={isAttachDrawerOpen}
                  onClose={() => setIsAttachDrawerOpen(false)}
                  onSelectGallery={() => fileInputRef.current?.click()}
                  onSelectCamera={() => setIsVideoRecorderOpen(true)}
                  onSelectFile={() => fileInputRef.current?.click()}
                  onSelectLocation={handleShareLocation}
                  onSelectContact={handleShareContact}
                />`;

if (content.includes(targetPaperclipBlock)) {
  content = content.replace(targetPaperclipBlock, '');
  console.log("Removed AttachmentDrawer from local paperclip button scope!");
} else {
  console.error("Target paperclip block not found!");
}

// 2. Insert AttachmentDrawer into the main input capsule wrapper
const targetCapsuleStart = `<div className="mx-auto my-3 w-[calc(100%-24px)] max-w-[640px] rounded-[24px] shadow-[0_1.5px_3.5px_rgba(0,0,0,0.08)] border border-black/[0.05] dark:border-zinc-800 bg-white dark:bg-[#182533] flex flex-col p-1.5 relative z-20 shrink-0 transition-all duration-200">`;

const replacementCapsuleStart = `<div className="mx-auto my-3 w-[calc(100%-24px)] max-w-[640px] rounded-[24px] shadow-[0_1.5px_3.5px_rgba(0,0,0,0.08)] border border-black/[0.05] dark:border-zinc-800 bg-white dark:bg-[#182533] flex flex-col p-1.5 relative z-20 shrink-0 transition-all duration-200">
          <AttachmentDrawer
            isOpen={isAttachDrawerOpen}
            onClose={() => setIsAttachDrawerOpen(false)}
            onSelectGallery={() => fileInputRef.current?.click()}
            onSelectCamera={() => setIsVideoRecorderOpen(true)}
            onSelectFile={() => fileInputRef.current?.click()}
            onSelectLocation={handleShareLocation}
            onSelectContact={handleShareContact}
          />`;

if (content.includes(targetCapsuleStart)) {
  content = content.replace(targetCapsuleStart, replacementCapsuleStart);
  console.log("Mounted AttachmentDrawer to the main input capsule scope!");
} else {
  console.error("Target capsule start block not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Drawer mounting positioning fixed!");

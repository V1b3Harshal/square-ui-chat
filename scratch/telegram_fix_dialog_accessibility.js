const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/media-editor-dialog.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Update imports
const targetImports = `import { Dialog, DialogContent } from "@/components/ui/dialog";`;
const replacementImports = `import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";`;

if (content.includes(targetImports)) {
  content = content.replace(targetImports, replacementImports);
  console.log("Dialog imports updated!");
} else {
  console.error("Target imports not found!");
}

// 2. Insert DialogTitle and DialogDescription inside DialogContent
const targetDialogContent = `<DialogContent className="max-w-[480px] p-0 overflow-hidden bg-zinc-950 border border-zinc-800 text-white rounded-3xl shadow-2xl">`;
const replacementDialogContent = `<DialogContent className="max-w-[480px] p-0 overflow-hidden bg-zinc-950 border border-zinc-800 text-white rounded-3xl shadow-2xl">
        <DialogTitle className="sr-only">Edit Photo</DialogTitle>
        <DialogDescription className="sr-only">Crop, rotate, and add captions before sending your photo</DialogDescription>`;

if (content.includes(targetDialogContent)) {
  content = content.replace(targetDialogContent, replacementDialogContent);
  console.log("Accessibility title and description inserted!");
} else {
  console.error("Target DialogContent not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Dialog accessibility fix complete!");

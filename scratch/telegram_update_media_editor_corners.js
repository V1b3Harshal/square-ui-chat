const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/media-editor-dialog.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Update Media Preview Container padding
const targetPreview = `<div className="relative aspect-square flex items-center justify-center bg-black overflow-hidden p-6">`;
const replacementPreview = `<div className="relative aspect-square flex items-center justify-center bg-black overflow-hidden p-4">`;

if (content.includes(targetPreview)) {
  content = content.replace(targetPreview, replacementPreview);
  console.log("Preview container padding updated!");
} else {
  console.error("targetPreview not found!");
}

// 2. Update Image Crop corner radius to rounded-lg
const targetImgRad = `cropToSquare ? "aspect-square object-cover rounded-xl" : "rounded-lg"`;
const replacementImgRad = `cropToSquare ? "aspect-square object-cover rounded-lg" : "rounded-lg"`;

if (content.includes(targetImgRad)) {
  content = content.replace(targetImgRad, replacementImgRad);
  console.log("Image crop radius updated!");
} else {
  console.error("targetImgRad not found!");
}

// 3. Update Timer selection pill corner radius
const targetTimerPills = `                  "py-1.5 px-1 rounded-xl text-[11px] font-bold border transition-all text-center",`;
const replacementTimerPills = `                  "py-1.5 px-1 rounded-lg text-[11px] font-bold border transition-all text-center",`;

if (content.includes(targetTimerPills)) {
  content = content.replace(targetTimerPills, replacementTimerPills);
  console.log("Timer selection pills radius updated!");
} else {
  console.error("targetTimerPills not found!");
}

// 4. Update Caption Input corner radius
const targetCaption = `rounded-2xl px-4 py-2.5 text-[14px]`;
const replacementCaption = `rounded-xl px-4 py-2.5 text-[14px]`;

if (content.includes(targetCaption)) {
  content = content.replace(targetCaption, replacementCaption);
  console.log("Caption input radius updated!");
} else {
  console.error("targetCaption not found!");
}

// 5. Update Action buttons corner radius
const targetCancel = `className="px-5 py-2.5 rounded-2xl hover:bg-zinc-800`;
const replacementCancel = `className="px-5 py-2.5 rounded-xl hover:bg-zinc-800`;

if (content.includes(targetCancel)) {
  content = content.replace(targetCancel, replacementCancel);
  console.log("Cancel button radius updated!");
} else {
  console.error("targetCancel not found!");
}

const targetSend = `className="flex items-center gap-1.5 px-6 py-2.5 bg-[#2481cc] hover:bg-[#2481cc]/95 text-white text-[14px] font-bold rounded-2xl transition-colors disabled:opacity-50"`;
const replacementSend = `className="flex items-center gap-1.5 px-6 py-2.5 bg-[#2481cc] hover:bg-[#2481cc]/95 text-white text-[14px] font-bold rounded-xl transition-colors disabled:opacity-50"`;

if (content.includes(targetSend)) {
  content = content.replace(targetSend, replacementSend);
  console.log("Send button radius updated!");
} else {
  console.error("targetSend not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Media editor dialog corners updated!");

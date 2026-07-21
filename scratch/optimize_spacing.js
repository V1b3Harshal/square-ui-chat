const fs = require('fs');
const path = require('path');

// 1. Update app/page.tsx (centering the main app layout frame to max-w-1520px)
const pagePath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\app\\page.tsx';
let pageContent = fs.readFileSync(pagePath, 'utf8');

pageContent = pageContent.replace(
  `      {/* Floating Desktop Frame Wrapper */}
      <div className="flex flex-1 overflow-hidden md:p-3 md:gap-3 bg-transparent">`,
  `      {/* Floating Desktop Frame Wrapper */}
      <div className="flex flex-1 overflow-hidden md:p-3 md:gap-3 bg-transparent max-w-[1520px] w-full mx-auto justify-center">`
);

fs.writeFileSync(pagePath, pageContent, 'utf8');
console.log("page.tsx layout centered successfully!");

// 2. Update components/chat/chat-conversation-view.tsx (tightening margins & padding)
const viewPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx';
let viewContent = fs.readFileSync(viewPath, 'utf8');

// Reduce header outer margin from mx-3 mt-3 to mx-2 mt-2
viewContent = viewContent.replace(
  `<div className="flex items-center justify-between mx-3 mt-3 px-4 py-2.5 rounded-[18px] border border-border/20 bg-background/80 dark:bg-zinc-950/80 backdrop-blur-md z-30 shrink-0">`,
  `<div className="flex items-center justify-between mx-2 mt-2 px-3 py-2 rounded-[16px] border border-border/20 bg-background/80 dark:bg-zinc-950/80 backdrop-blur-md z-30 shrink-0">`
);

// Reduce banners outer margin/padding in banners container
viewContent = viewContent.replace(
  `<div className="flex flex-col gap-1.5 px-3 z-20 shrink-0">`,
  `<div className="flex flex-col gap-1.5 px-2 z-20 shrink-0">`
);

// Reduce bottom floating input card margins and padding
viewContent = viewContent.replace(
  `<div className="px-3 pb-3 bg-transparent z-25 shrink-0 w-full">`,
  `<div className="px-2 pb-2 bg-transparent z-25 shrink-0 w-full">`
);
viewContent = viewContent.replace(
  `<div className="rounded-[20px] border border-border/20 bg-background/85 dark:bg-zinc-950/85 backdrop-blur-md p-2 space-y-2 flex flex-col transition-all duration-200">`,
  `<div className="rounded-[18px] border border-border/20 bg-background/85 dark:bg-zinc-950/85 backdrop-blur-md p-2 space-y-2 flex flex-col transition-all duration-200">`
);

// Tighten messages container inner padding to maximize width
viewContent = viewContent.replace(
  `<div className="w-full px-3 md:px-6 py-4 space-y-3 flex flex-col">`,
  `<div className="w-full px-2 md:px-3 py-3 space-y-2.5 flex flex-col">`
);

fs.writeFileSync(viewPath, viewContent, 'utf8');
console.log("chat-conversation-view.tsx spacing optimized successfully!");

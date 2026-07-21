const fs = require('fs');
const path = require('path');

// 1. Update components/chat/chat-main.tsx
const mainPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-main.tsx';
let mainContent = fs.readFileSync(mainPath, 'utf8');

// Update Welcome Screen container
mainContent = mainContent.replace(
  `  if (!conversationId || !recipient) {
    return (
      <div className="flex-1 h-full rounded-[24px] border border-border/20 bg-card dark:bg-zinc-950 overflow-hidden relative">
        <ChatWelcomeScreen username={currentUser.name} />
      </div>
    );
  }`,
  `  if (!conversationId || !recipient) {
    return (
      <div className="flex-1 h-full flex justify-center">
        <div className="flex-grow max-w-[600px] w-full h-full rounded-[24px] border border-border/20 bg-card dark:bg-zinc-950 overflow-hidden relative">
          <ChatWelcomeScreen username={currentUser.name} />
        </div>
      </div>
    );
  }`
);

// Update Central Chat View Card width and flex parent layout
mainContent = mainContent.replace(
  `      ) : (
        <div className="flex-1 flex overflow-hidden h-full">
          
          {/* Central Chat View Card */}
          <div 
            className="flex-grow flex flex-col min-w-0 h-full rounded-[24px] border border-border/20 bg-card dark:bg-zinc-950 overflow-hidden"`,
  `      ) : (
        <div className="flex-1 flex overflow-hidden h-full justify-center">
          
          {/* Central Chat View Card */}
          <div 
            className="flex-grow max-w-[600px] w-full flex flex-col min-w-0 h-full rounded-[24px] border border-border/20 bg-card dark:bg-zinc-950 overflow-hidden"`
);

fs.writeFileSync(mainPath, mainContent, 'utf8');
console.log("chat-main.tsx updated successfully!");

// 2. Update components/chat/chat-conversation-view.tsx
const viewPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx';
let viewContent = fs.readFileSync(viewPath, 'utf8');

// Replace inner message list container max-w with w-full
viewContent = viewContent.replace(
  `<div className="max-w-[640px] w-full mx-auto px-3 md:px-6 py-4 space-y-3 flex flex-col">`,
  `<div className="w-full px-3 md:px-6 py-4 space-y-3 flex flex-col">`
);

// Replace inner input card container max-w with w-full
viewContent = viewContent.replace(
  `<div className="max-w-[640px] mx-auto w-full relative">`,
  `<div className="w-full relative">`
);

fs.writeFileSync(viewPath, viewContent, 'utf8');
console.log("chat-conversation-view.tsx updated successfully!");

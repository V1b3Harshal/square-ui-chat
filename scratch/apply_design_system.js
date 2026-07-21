const fs = require('fs');
const path = require('path');

// 1. Update app/page.tsx
const pagePath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\app\\page.tsx';
let pageContent = fs.readFileSync(pagePath, 'utf8');

// Align Column 1 Card style
pageContent = pageContent.replace(
  `        {/* Column 1: Left Navigation Bar (Desktop) */}
        <div className="hidden md:block w-[76px] xl:w-[240px] shrink-0 h-full rounded-[24px] border border-border/20 bg-sidebar dark:bg-zinc-900 overflow-hidden">`,
  `        {/* Column 1: Left Navigation Bar (Desktop) */}
        <div className="hidden md:block w-[76px] xl:w-[240px] shrink-0 h-full rounded-[24px] border border-border/20 bg-background/65 dark:bg-zinc-950/60 backdrop-blur-md overflow-hidden">`
);

// Align Column 2 Card style
pageContent = pageContent.replace(
  `        {/* Column 2: Middle Sidebar (Chats list or Discover directory or Settings details) */}
        <div className="hidden md:block w-80 shrink-0 h-full rounded-[24px] border border-border/20 bg-card dark:bg-zinc-950 overflow-hidden">`,
  `        {/* Column 2: Middle Sidebar (Chats list or Discover directory or Settings details) */}
        <div className="hidden md:block w-80 shrink-0 h-full rounded-[24px] border border-border/20 bg-background/65 dark:bg-zinc-950/60 backdrop-blur-md overflow-hidden">`
);

fs.writeFileSync(pagePath, pageContent, 'utf8');
console.log("page.tsx design system applied!");

// 2. Update components/chat/chat-main.tsx
const mainPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-main.tsx';
let mainContent = fs.readFileSync(mainPath, 'utf8');

// Align Welcome Screen Card style
mainContent = mainContent.replace(
  `  if (!conversationId || !recipient) {
    return (
      <div className="flex-1 h-full flex justify-center">
        <div className="flex-grow max-w-[600px] w-full h-full rounded-[24px] border border-border/20 bg-card dark:bg-zinc-950 overflow-hidden relative">`,
  `  if (!conversationId || !recipient) {
    return (
      <div className="flex-1 h-full flex justify-center">
        <div className="flex-grow max-w-[600px] w-full h-full rounded-[24px] border border-border/20 bg-background/65 dark:bg-zinc-950/60 backdrop-blur-md overflow-hidden relative">`
);

// Align Central Chat Card style & add gap-3 to the parent container
mainContent = mainContent.replace(
  `      ) : (
        <div className="flex-1 flex overflow-hidden h-full justify-center">
          
          {/* Central Chat View Card */}
          <div 
            className="flex-grow max-w-[600px] w-full flex flex-col min-w-0 h-full rounded-[24px] border border-border/20 bg-card dark:bg-zinc-950 overflow-hidden"`,
  `      ) : (
        <div className="flex-1 flex overflow-hidden h-full justify-center gap-3">
          
          {/* Central Chat View Card */}
          <div 
            className="flex-grow max-w-[600px] w-full flex flex-col min-w-0 h-full rounded-[24px] border border-border/20 bg-background/65 dark:bg-zinc-950/60 backdrop-blur-md overflow-hidden"`
);

// Align Right Panel Card style: remove pl-3 and merge borders directly on the card
mainContent = mainContent.replace(
  `          {/* 3rd Column Desktop Right Panel Card */}
          <div className="hidden lg:block w-72 shrink-0 h-full pl-3">
            <div className="h-full rounded-[24px] border border-border/20 bg-sidebar dark:bg-zinc-900 overflow-hidden">
              <ChatRightPanel 
                currentUser={currentUser}
                recipient={recipient}
                messages={messages}
              />
            </div>
          </div>`,
  `          {/* 3rd Column Desktop Right Panel Card */}
          <div className="hidden lg:block w-72 shrink-0 h-full rounded-[24px] border border-border/20 bg-background/65 dark:bg-zinc-950/60 backdrop-blur-md overflow-hidden">
            <ChatRightPanel 
              currentUser={currentUser}
              recipient={recipient}
              messages={messages}
            />
          </div>`
);

fs.writeFileSync(mainPath, mainContent, 'utf8');
console.log("chat-main.tsx design system applied!");

const fs = require('fs');
const path = require('path');

// 1. Update app/page.tsx to apply max-width rules directly on Columns 3 & 4 container
const pagePath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\app\\page.tsx';
let pageContent = fs.readFileSync(pagePath, 'utf8');

pageContent = pageContent.replace(
  `        {/* Columns 3 & 4: Main Chat Area */}
        <div className="flex-grow flex-1 flex flex-col overflow-hidden relative h-full">`,
  `        {/* Columns 3 & 4: Main Chat Area */}
        <div className="flex-grow flex-1 max-w-[600px] lg:max-w-[900px] w-full flex flex-col overflow-hidden relative h-full">`
);

fs.writeFileSync(pagePath, pageContent, 'utf8');
console.log("page.tsx gaps fixed!");

// 2. Update components/chat/chat-main.tsx to remove inner centering layout overrides
const mainPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-main.tsx';
let mainContent = fs.readFileSync(mainPath, 'utf8');

// Replace welcome screen layout
mainContent = mainContent.replace(
  `  if (!conversationId || !recipient) {
    return (
      <div className="flex-1 h-full flex justify-center">
        <div className="flex-grow max-w-[600px] w-full h-full rounded-[24px] border border-border/20 bg-background/65 dark:bg-zinc-950/60 backdrop-blur-md overflow-hidden relative">
          <ChatWelcomeScreen username={currentUser.name} />
        </div>
      </div>
    );
  }`,
  `  if (!conversationId || !recipient) {
    return (
      <div className="flex-grow max-w-[600px] w-full h-full rounded-[24px] border border-border/20 bg-background/65 dark:bg-zinc-950/60 backdrop-blur-md overflow-hidden relative">
        <ChatWelcomeScreen username={currentUser.name} />
      </div>
    );
  }`
);

// Replace main content container layout
mainContent = mainContent.replace(
  `      ) : (
        <div className="flex-1 flex overflow-hidden h-full justify-center gap-3">`,
  `      ) : (
        <div className="flex-1 flex overflow-hidden h-full gap-3">`
);

fs.writeFileSync(mainPath, mainContent, 'utf8');
console.log("chat-main.tsx gaps fixed!");

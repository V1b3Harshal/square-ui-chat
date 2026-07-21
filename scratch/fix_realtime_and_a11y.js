const fs = require('fs');
const path = require('path');

// 1. Update app/page.tsx (adding SheetTitle and SheetDescription imports & elements)
const pagePath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\app\\page.tsx';
let pageContent = fs.readFileSync(pagePath, 'utf8');

// Update imports
pageContent = pageContent.replace(
  `import { Sheet, SheetContent } from "@/components/ui/sheet";`,
  `import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";`
);

// Add accessible titles inside the SheetContent
pageContent = pageContent.replace(
  `        <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
          <SheetContent
            side="left"
            className="w-72 p-0 border-none [&>button]:hidden z-50"
          >
            <ChatSidebar `,
  `        <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
          <SheetContent
            side="left"
            className="w-72 p-0 border-none [&>button]:hidden z-50"
          >
            <SheetTitle className="sr-only">Navigation Sidebar</SheetTitle>
            <SheetDescription className="sr-only">Mobile chat and settings navigation menu</SheetDescription>
            <ChatSidebar `
);

fs.writeFileSync(pagePath, pageContent, 'utf8');
console.log("page.tsx Sheet accessibility warning resolved!");

// 2. Update components/chat/chat-sidebar.tsx (realtime channel subscription name uniqueness)
const sidebarPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-sidebar.tsx';
let sidebarContent = fs.readFileSync(sidebarPath, 'utf8');

sidebarContent = sidebarContent.replace(
  `      .channel(\`chat-sidebar-realtime-\${currentUser.id}\`)`,
  `      .channel(\`chat-sidebar-realtime-\${currentUser.id}-\${Math.random().toString(36).substring(2, 9)}\`)`
);

fs.writeFileSync(sidebarPath, sidebarContent, 'utf8');
console.log("chat-sidebar.tsx realtime duplicate channels crash resolved!");

// 3. Update components/chat/chat-main.tsx (uniqueness for message & call streams)
const mainPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-main.tsx';
let mainContent = fs.readFileSync(mainPath, 'utf8');

mainContent = mainContent.replace(
  `      .channel(\`chat-messages-\${conversationId}\`)`,
  `      .channel(\`chat-messages-\${conversationId}-\${Math.random().toString(36).substring(2, 9)}\`)`
);

mainContent = mainContent.replace(
  `      .channel(\`user-calls-\${currentTargetId}\`)`,
  `      .channel(\`user-calls-\${currentTargetId}-\${Math.random().toString(36).substring(2, 9)}\`)`
);

fs.writeFileSync(mainPath, mainContent, 'utf8');
console.log("chat-main.tsx realtime duplicate channels crash resolved!");

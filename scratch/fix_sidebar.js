const fs = require('fs');
const path = require('path');

const sidebarPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-sidebar.tsx';
let content = fs.readFileSync(sidebarPath, 'utf8');

// 1. Update active story mask background and indicator border
content = content.replace(
  `                        <div className="bg-sidebar rounded-full p-[2px]">`,
  `                        <div className="bg-card dark:bg-zinc-900 rounded-full p-[2px]">`
);

content = content.replace(
  `                        <div className="absolute bottom-0.5 right-0.5 size-3 bg-emerald-500 rounded-full border-2 border-sidebar" />`,
  `                        <div className="absolute bottom-0.5 right-0.5 size-3 bg-emerald-500 rounded-full border-2 border-background" />`
);

// 2. Update stories header row bg from bg-sidebar-header/35 to bg-muted/20
content = content.replace(
  `<div className="p-3 border-b border-border/40 space-y-2 bg-sidebar-header/35">`,
  `<div className="p-3 border-b border-border/40 space-y-2 bg-muted/20">`
);

// 3. Update active conversation item styling to keep rounded corners
content = content.replace(
  `isActive ? "bg-sidebar-accent border-l-2 border-primary rounded-l-none" : "hover:bg-accent/40"`,
  `isActive ? "bg-primary/10 text-primary font-bold" : "hover:bg-accent/40 text-muted-foreground hover:text-foreground"`
);

fs.writeFileSync(sidebarPath, content, 'utf8');
console.log("chat-sidebar.tsx style fixed successfully!");

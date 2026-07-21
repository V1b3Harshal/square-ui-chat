const fs = require('fs');
const path = require('path');

// 1. Update chat-main.tsx
const mainPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-main.tsx';
let mainContent = fs.readFileSync(mainPath, 'utf8').replace(/\r\n/g, '\n');

// Stretch loading screen
mainContent = mainContent.replace(
  'className="flex-1 flex flex-col items-center justify-center text-muted-foreground rounded-[24px] border border-border/20 bg-card dark:bg-zinc-950 overflow-hidden h-full"',
  'className="flex-1 flex flex-col items-center justify-center text-muted-foreground rounded-none md:rounded-[24px] border-0 md:border md:border-border/20 bg-card dark:bg-zinc-950 overflow-hidden h-full"'
);

// Stretch central chat container
mainContent = mainContent.replace(
  'className="flex-grow max-w-[600px] w-full flex flex-col min-w-0 h-full rounded-[24px] border border-border/20 bg-background/65 dark:bg-zinc-950/60 backdrop-blur-md overflow-hidden"',
  'className="flex-grow max-w-[600px] w-full flex flex-col min-w-0 h-full rounded-none md:rounded-[24px] border-0 md:border md:border-border/20 bg-background/65 dark:bg-zinc-950/60 md:backdrop-blur-md overflow-hidden"'
);

fs.writeFileSync(mainPath, mainContent.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-main.tsx mobile styling stretched successfully!");

// 2. Update chat-conversation-view.tsx
const viewPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx';
let viewContent = fs.readFileSync(viewPath, 'utf8').replace(/\r\n/g, '\n');

// Remove ArrowLeft back button block
const backButtonBlock = `          <Button
            variant="ghost"
            size="icon"
            onClick={onReset}
            className="md:hidden size-9 rounded-full bg-secondary/50 flex items-center justify-center shrink-0"
            title="Go back"
          >
            <ArrowLeft className="size-5 text-muted-foreground" />
          </Button>`;

const normalizedBackButton = backButtonBlock.replace(/\r\n/g, '\n').trim();
if (viewContent.includes(normalizedBackButton)) {
  viewContent = viewContent.replace(normalizedBackButton, '');
  console.log("ArrowLeft back button removed.");
} else {
  console.error("ArrowLeft back button block not found!");
}

// Stretch floating header bar
viewContent = viewContent.replace(
  'className="flex items-center justify-between mx-2 mt-2 px-3 py-2 rounded-[16px] border border-border/20 bg-background/80 dark:bg-zinc-950/80 backdrop-blur-md z-30 shrink-0"',
  'className="flex items-center justify-between mx-0 mt-0 md:mx-2 md:mt-2 px-3 py-2 rounded-none md:rounded-[16px] border-x-0 border-t-0 md:border border-border/20 bg-background/80 dark:bg-zinc-950/80 backdrop-blur-md z-30 shrink-0"'
);

// Stretch bottom floating input capsule wrapper
viewContent = viewContent.replace(
  'className="px-2 pb-2 bg-transparent z-25 shrink-0 w-full"',
  'className="px-0 pb-0 md:px-2 md:pb-2 bg-transparent z-25 shrink-0 w-full"'
);

// Stretch blocked banner container
viewContent = viewContent.replace(
  'className="rounded-[18px] border border-border/20 bg-background/85 dark:bg-zinc-950/85 backdrop-blur-md p-3 text-center text-xs font-semibold text-muted-foreground flex items-center justify-center gap-1.5 shrink-0 select-none animate-in fade-in duration-200"',
  'className="rounded-none md:rounded-[18px] border-x-0 border-b-0 md:border border-border/20 bg-background/85 dark:bg-zinc-950/85 backdrop-blur-md p-3 text-center text-xs font-semibold text-muted-foreground flex items-center justify-center gap-1.5 shrink-0 select-none animate-in fade-in duration-200"'
);

// Stretch main input container
viewContent = viewContent.replace(
  'className="rounded-[18px] border border-border/20 bg-background/85 dark:bg-zinc-950/85 backdrop-blur-md p-2 space-y-2 flex flex-col transition-all duration-200"',
  'className="rounded-none md:rounded-[18px] border-x-0 border-b-0 md:border border-border/20 bg-background/85 dark:bg-zinc-950/85 backdrop-blur-md p-2 space-y-2 flex flex-col transition-all duration-200"'
);

fs.writeFileSync(viewPath, viewContent.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-conversation-view.tsx mobile styling stretched successfully!");

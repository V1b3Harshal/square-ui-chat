const fs = require('fs');
const path = require('path');

// 1. Update app/page.tsx to hide outer mobile header when activeConversationId is active
const pagePath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\app\\page.tsx';
let pageContent = fs.readFileSync(pagePath, 'utf8');

pageContent = pageContent.replace(
  `          {/* Mobile Header (Only visible if sidebar open button is needed) */}
          <div className="flex md:hidden items-center justify-between border-b border-border px-4 h-14 bg-background z-20">`,
  `          {/* Mobile Header (Only visible if sidebar open button is needed and no conversation is active) */}
          {!activeConversationId && (
            <div className="flex md:hidden items-center justify-between border-b border-border px-4 h-14 bg-background z-20">`
);

// Close the conditional block wrapper for the mobile header
pageContent = pageContent.replace(
  `            <div className="flex items-center gap-1">
              <span className="text-xs font-bold text-muted-foreground mr-1">@{user.username}</span>
              <ThemeToggle />
            </div>
          </div>`,
  `            <div className="flex items-center gap-1">
              <span className="text-xs font-bold text-muted-foreground mr-1">@{user.username}</span>
              <ThemeToggle />
            </div>
          </div>
          )}`
);

fs.writeFileSync(pagePath, pageContent, 'utf8');
console.log("page.tsx mobile header unification applied!");

// 2. Update components/chat/chat-conversation-view.tsx
const viewPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx';
let viewContent = fs.readFileSync(viewPath, 'utf8');

// Import ArrowLeft icon
viewContent = viewContent.replace(
  `XIcon, PaperclipIcon, EyeIcon, EyeOffIcon, MicIcon, StopCircleIcon, Github, Smile, MenuIcon, Sticker, Keyboard, Trash2, Check, Star, Video, Phone, Share2`,
  `XIcon, PaperclipIcon, EyeIcon, EyeOffIcon, MicIcon, StopCircleIcon, Github, Smile, MenuIcon, Sticker, Keyboard, Trash2, Check, Star, Video, Phone, Share2, ArrowLeft`
);

// Replace menu button with ArrowLeft back button
viewContent = viewContent.replace(
  `          {onMenuClick && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onMenuClick}
              className="md:hidden size-9 rounded-full bg-secondary/50 flex items-center justify-center shrink-0"
              title="Open menu"
            >
              <MenuIcon className="size-5 text-muted-foreground" />
            </Button>
          )}`,
  `          <Button
            variant="ghost"
            size="icon"
            onClick={onReset}
            className="md:hidden size-9 rounded-full bg-secondary/50 flex items-center justify-center shrink-0"
            title="Go back"
          >
            <ArrowLeft className="size-5 text-muted-foreground" />
          </Button>`
);

fs.writeFileSync(viewPath, viewContent, 'utf8');
console.log("chat-conversation-view.tsx back button unification applied!");

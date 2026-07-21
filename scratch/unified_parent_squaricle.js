const fs = require('fs');
const path = require('path');

const pagePath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\app\\page.tsx';
let pageContent = fs.readFileSync(pagePath, 'utf8');

// 1. Add inset padding to the outermost fixed wrapper so the parent card doesn't hit screen edges
pageContent = pageContent.replace(
  `    <div 
      className="fixed inset-0 flex flex-col overflow-hidden bg-gradient-to-tr from-slate-100 via-zinc-200 to-indigo-100 dark:from-zinc-950 dark:via-slate-900 dark:to-zinc-950"
      style={{ height: "var(--visual-height, 100vh)" }}
    >`,
  `    <div 
      className="fixed inset-0 flex flex-col overflow-hidden bg-gradient-to-tr from-slate-100 via-zinc-200 to-indigo-100 dark:from-zinc-950 dark:via-slate-900 dark:to-zinc-950 p-0 md:p-4 select-none"
      style={{ height: "var(--visual-height, 100vh)" }}
    >`
);

// 2. Add glassmorphic parent squaricle container attributes to the desktop frame wrapper
pageContent = pageContent.replace(
  `      {/* Floating Desktop Frame Wrapper */}
      <div className="flex flex-1 overflow-hidden md:p-3 md:gap-3 bg-transparent max-w-[1520px] w-full mx-auto justify-center">`,
  `      {/* Floating Desktop Frame Wrapper */}
      <div className="flex flex-1 overflow-hidden bg-transparent md:bg-white/10 md:dark:bg-zinc-950/20 md:backdrop-blur-lg md:border md:border-border/15 md:rounded-[32px] md:p-3 md:gap-3 max-w-[1520px] w-full mx-auto justify-center">`
);

fs.writeFileSync(pagePath, pageContent, 'utf8');
console.log("page.tsx parent squaricle container applied successfully!");

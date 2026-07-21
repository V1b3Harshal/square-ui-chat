const fs = require('fs');
const path = require('path');

// Revert max-width on the Columns 3 & 4 parent in app/page.tsx
const pagePath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\app\\page.tsx';
let pageContent = fs.readFileSync(pagePath, 'utf8');

pageContent = pageContent.replace(
  `        {/* Columns 3 & 4: Main Chat Area */}
        <div className="flex-grow flex-1 max-w-[600px] lg:max-w-[900px] w-full flex flex-col overflow-hidden relative h-full">`,
  `        {/* Columns 3 & 4: Main Chat Area */}
        <div className="flex-grow flex-1 min-w-0 flex flex-col overflow-hidden relative h-full">`
);

fs.writeFileSync(pagePath, pageContent, 'utf8');
console.log("page.tsx layout reverted to flexible mode!");

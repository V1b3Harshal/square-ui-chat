const fs = require('fs');
const path = require('path');

const pagePath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\app\\page.tsx';
let pageContent = fs.readFileSync(pagePath, 'utf8');

// Replace the old Sheet import with Avatar imports
pageContent = pageContent.replace(
  `import { Sheet, SheetContent } from "@/components/ui/sheet";`,
  `import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";`
);

// Add cn import
pageContent = pageContent.replace(
  `import { ThemeToggle } from "@/components/theme-toggle";`,
  `import { ThemeToggle } from "@/components/theme-toggle";\nimport { cn } from "@/lib/utils";`
);

fs.writeFileSync(pagePath, pageContent, 'utf8');
console.log("Imports in page.tsx updated successfully!");

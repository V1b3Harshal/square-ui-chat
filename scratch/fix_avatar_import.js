const fs = require('fs');
const path = require('path');

const pagePath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\app\\page.tsx';
let pageContent = fs.readFileSync(pagePath, 'utf8');

pageContent = pageContent.replace(
  `import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";`,
  `import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";`
);

fs.writeFileSync(pagePath, pageContent, 'utf8');
console.log("Avatar import fixed!");

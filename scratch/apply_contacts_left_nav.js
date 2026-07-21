const fs = require('fs');
const path = require('path');

const navPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\left-navbar.tsx';
let content = fs.readFileSync(navPath, 'utf8').replace(/\r\n/g, '\n');

// Update imports
content = content.replace(
  `import { MessageSquare, Compass, Settings, LogOut, Shield } from "lucide-react";`,
  `import { MessageSquare, Compass, Settings, LogOut, Shield, Users } from "lucide-react";`
);

// Update interface
content = content.replace(
  `  activeTab: "chats" | "discover" | "settings";`,
  `  activeTab: "chats" | "contacts" | "discover" | "settings";`
);
content = content.replace(
  `  setActiveTab: (tab: "chats" | "discover" | "settings") => void;`,
  `  setActiveTab: (tab: "chats" | "contacts" | "discover" | "settings") => void;`
);

// Update navItems array
const targetNavItems = `  const navItems = [
    {
      id: "chats" as const,
      label: "Messages",
      icon: MessageSquare,
      badge: totalUnreadCount > 0 ? totalUnreadCount : undefined
    },
    {
      id: "discover" as const,
      label: "Discover",
      icon: Compass
    },
    {
      id: "settings" as const,
      label: "Settings",
      icon: Settings
    }
  ];`;

const replacementNavItems = `  const navItems = [
    {
      id: "chats" as const,
      label: "Messages",
      icon: MessageSquare,
      badge: totalUnreadCount > 0 ? totalUnreadCount : undefined
    },
    {
      id: "contacts" as const,
      label: "Contacts",
      icon: Users
    },
    {
      id: "discover" as const,
      label: "Discover",
      icon: Compass
    },
    {
      id: "settings" as const,
      label: "Settings",
      icon: Settings
    }
  ];`;

if (content.includes(targetNavItems)) {
  content = content.replace(targetNavItems, replacementNavItems);
  fs.writeFileSync(navPath, content.replace(/\n/g, '\r\n'), 'utf8');
  console.log("left-navbar.tsx updated successfully!");
} else {
  console.error("Target navItems not found!");
}

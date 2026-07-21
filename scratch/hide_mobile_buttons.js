const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Hide setPrivacyMode button on mobile
const targetPrivacy = `            <Button
              variant="ghost"
              size="icon"
              onClick={() => setPrivacyMode(!privacyMode)}
              className={cn("size-9 rounded-full bg-secondary/50", privacyMode && "bg-primary/10 text-primary")}`;

const replacementPrivacy = `            <Button
              variant="ghost"
              size="icon"
              onClick={() => setPrivacyMode(!privacyMode)}
              className={cn("hidden md:inline-flex size-9 rounded-full bg-secondary/50", privacyMode && "bg-primary/10 text-primary")}`;

if (content.includes(targetPrivacy)) {
  content = content.replace(targetPrivacy, replacementPrivacy);
  console.log("Privacy button hidden on mobile!");
} else {
  console.error("Privacy button block not found!");
}

// 2. Hide Close button on mobile
const targetClose = `            {/* Close Conversation Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={onReset}
              className="size-9 rounded-full border border-border/50 bg-secondary/50 hover:bg-destructive/10 hover:text-destructive transition-colors shrink-0"`;

const replacementClose = `            {/* Close Conversation Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={onReset}
              className="hidden md:inline-flex size-9 rounded-full border border-border/50 bg-secondary/50 hover:bg-destructive/10 hover:text-destructive transition-colors shrink-0"`;

if (content.includes(targetClose)) {
  content = content.replace(targetClose, replacementClose);
  console.log("Close button hidden on mobile!");
} else {
  console.error("Close button block not found!");
}

// 3. Hide Search button on mobile
const targetSearch = `            {/* Search Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setShowSearch((prev) => !prev);
                setMessageSearchQuery("");
              }}
              className={cn(
                "size-9 rounded-full transition-all duration-200",
                showSearch ? "bg-primary/10 text-primary" : "bg-secondary/50 hover:bg-secondary text-muted-foreground"
              )}`;

const replacementSearch = `            {/* Search Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setShowSearch((prev) => !prev);
                setMessageSearchQuery("");
              }}
              className={cn(
                "hidden md:inline-flex size-9 rounded-full transition-all duration-200",
                showSearch ? "bg-primary/10 text-primary" : "bg-secondary/50 hover:bg-secondary text-muted-foreground"
              )}`;

if (content.includes(targetSearch)) {
  content = content.replace(targetSearch, replacementSearch);
  console.log("Search button hidden on mobile!");
} else {
  console.error("Search button block not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Mobile buttons hide patch complete!");

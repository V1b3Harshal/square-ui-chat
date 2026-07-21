const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Update swipe gesture logic to left swipe and add vibration
const targetTouchHandlers = `  const handleTouchStart = (e: React.TouchEvent) => { 
    touchStartX.current = e.touches[0].clientX; 
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    const diff = e.touches[0].clientX - touchStartX.current;
    if (diff > 0) setSwipeOffset(Math.min(diff, 80));
  };
  const handleTouchEnd = () => {
    if (swipeOffset > 50 && onReply) onReply(message);
    setSwipeOffset(0);
    const now = Date.now();
    if (now - lastTapTime.current < 300 && onReaction)
      onReaction(message.id, message.reaction === "❤️" ? null : "❤️");
    lastTapTime.current = now;
  };`;

const replacementTouchHandlers = `  const handleTouchStart = (e: React.TouchEvent) => { 
    touchStartX.current = e.touches[0].clientX; 
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    const diff = touchStartX.current - e.touches[0].clientX; // Dragging to the left (Telegram behavior)
    if (diff > 0) {
      setSwipeOffset(-Math.min(diff, 70));
    } else {
      setSwipeOffset(0);
    }
  };
  const handleTouchEnd = () => {
    if (swipeOffset < -45 && onReply) {
      if (navigator.vibrate) navigator.vibrate(10); // Native vibration tick
      onReply(message);
    }
    setSwipeOffset(0);
    const now = Date.now();
    if (now - lastTapTime.current < 300 && onReaction)
      onReaction(message.id, message.reaction === "❤️" ? null : "❤️");
    lastTapTime.current = now;
  };`;

if (content.includes(targetTouchHandlers)) {
  content = content.replace(targetTouchHandlers, replacementTouchHandlers);
  console.log("Swipe-to-reply swipe direction updated!");
} else {
  console.error("Target touch handlers not found!");
}

// 2. Update reply icon to appear on the right side inside a circular badge
const targetReplyIcon = `      {swipeOffset > 10 && !isMultiSelectMode && (
        <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-full pl-2 opacity-60">
          <Reply className="size-5 text-muted-foreground" />
        </div>
      )}`;

const replacementReplyIcon = `      {swipeOffset < -10 && !isMultiSelectMode && (
        <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full pr-4 opacity-80 animate-in zoom-in duration-150">
          <div className="size-8 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-foreground shrink-0"><path d="M9 17H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-4"/><polyline points="12 13 9 10 12 7"/><path d="M9 10h11"/></svg>
          </div>
        </div>
      )}`;

if (content.includes(targetReplyIcon)) {
  content = content.replace(targetReplyIcon, replacementReplyIcon);
  console.log("Swipe reply icon container updated!");
} else {
  console.error("Target reply icon block not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-message.tsx swipe logic update complete!");

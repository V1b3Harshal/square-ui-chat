const fs = require('fs');

const pathMsg = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-message.tsx';
const pathView = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';

// 1. Add 'message-bubble' class to bubble container in chat-message.tsx
let msgContent = fs.readFileSync(pathMsg, 'utf8').replace(/\r\n/g, '\n');
const targetBubbleClass = `          className={cn(
            "relative transition-all duration-150 cursor-pointer select-none rounded-2xl",`;

const replacementBubbleClass = `          className={cn(
            "relative transition-all duration-150 cursor-pointer select-none rounded-2xl message-bubble",`;

if (msgContent.includes(targetBubbleClass)) {
  msgContent = msgContent.replace(targetBubbleClass, replacementBubbleClass);
  console.log("chat-message.tsx message-bubble class added!");
} else {
  console.error("Target bubble class in chat-message.tsx not found!");
}

fs.writeFileSync(pathMsg, msgContent.replace(/\n/g, '\r\n'), 'utf8');

// 2. Overhaul handleScrollToMessage in chat-conversation-view.tsx
let viewContent = fs.readFileSync(pathView, 'utf8').replace(/\r\n/g, '\n');
const targetScrollTo = `  const handleScrollToMessage = (id: string) => {
    const el = messageRefs.current.get(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("ring-2", "ring-primary/40", "rounded-xl");
      setTimeout(() => {
        el.classList.remove("ring-2", "ring-primary/40", "rounded-xl");
      }, 1500);
    }
  };`;

const replacementScrollTo = `  const handleScrollToMessage = (id: string) => {
    const el = messageRefs.current.get(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      const bubble = el.querySelector(".message-bubble");
      if (bubble) {
        bubble.classList.add("ring-[2.5px]", "ring-[#2481cc]/60", "dark:ring-sky-400/60");
        setTimeout(() => {
          bubble.classList.remove("ring-[2.5px]", "ring-[#2481cc]/60", "dark:ring-sky-400/60");
        }, 1200);
      }
    }
  };`;

if (viewContent.includes(targetScrollTo)) {
  viewContent = viewContent.replace(targetScrollTo, replacementScrollTo);
  console.log("chat-conversation-view.tsx handleScrollToMessage updated!");
} else {
  console.error("Target scroll function in chat-conversation-view.tsx not found!");
}

fs.writeFileSync(pathView, viewContent.replace(/\n/g, '\r\n'), 'utf8');
console.log("Scroll highlight fix complete!");

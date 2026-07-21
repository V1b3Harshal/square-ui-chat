const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Replace handleScrollToMessage with Telegram-style background flash and slow fade-out
const targetScrollTo = `  const handleScrollToMessage = (id: string) => {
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

const replacementScrollTo = `  const handleScrollToMessage = (id: string) => {
    const el = messageRefs.current.get(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      const bubble = el.querySelector(".message-bubble");
      if (bubble) {
        // Flash background instantly on scroll target
        bubble.classList.add("!bg-[#bce0fc]/70", "dark:!bg-[#2b5278]/80", "duration-[0ms]");
        setTimeout(() => {
          // Transition back to default style slowly over 1 second (Telegram way)
          bubble.classList.remove("duration-[0ms]");
          bubble.classList.add("duration-[1000ms]");
          bubble.classList.remove("!bg-[#bce0fc]/70", "dark:!bg-[#2b5278]/80");
          setTimeout(() => {
            bubble.classList.remove("duration-[1000ms]");
          }, 1000);
        }, 200);
      }
    }
  };`;

if (content.includes(targetScrollTo)) {
  content = content.replace(targetScrollTo, replacementScrollTo);
  console.log("Telegram-style background flash updated!");
} else {
  console.error("Target scroll function not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Scroll animation update complete!");

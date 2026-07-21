const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-main.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const targetInsertRealtime = `        (payload) => {
          setMessages((prev) => {
            const mapped = mapDbMessage(payload.new, prev);
            if (prev.some((m) => m.id === mapped.id)) return prev;
            return [...prev, mapped];
          });
        }`;

const replacementInsertRealtime = `        (payload) => {
          setMessages((prev) => {
            const mapped = mapDbMessage(payload.new, prev);
            if (prev.some((m) => m.id === mapped.id)) return prev;

            // If the incoming message is from the current user, replace the optimistic message
            if (payload.new.sender_id === currentUser?.id) {
              const tempIndex = prev.findIndex((m) => m.id.startsWith("temp-"));
              if (tempIndex !== -1) {
                const next = [...prev];
                next[tempIndex] = mapped;
                return next;
              }
            }

            return [...prev, mapped];
          });
        }`;

if (content.includes(targetInsertRealtime)) {
  content = content.replace(targetInsertRealtime, replacementInsertRealtime);
  console.log("Realtime insert race condition resolved!");
} else {
  console.error("Target realtime insert block not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Duplicate render fix applied successfully!");

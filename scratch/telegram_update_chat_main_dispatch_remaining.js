const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-main.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. handleSendMessage dispatch
const targetSend = `      setMessages((prev) => {
        if (prev.some((m) => m.id === mapped.id)) {
          return prev.filter((m) => m.id !== localId);
        }
        return prev.map((m) => m.id === localId ? mapped : m);
      });`;

const replacementSend = `      setMessages((prev) => {
        if (prev.some((m) => m.id === mapped.id)) {
          return prev.filter((m) => m.id !== localId);
        }
        return prev.map((m) => m.id === localId ? mapped : m);
      });
      window.dispatchEvent(new Event("ghost:messages_changed"));`;

if (content.includes(targetSend)) {
  content = content.replace(targetSend, replacementSend);
  console.log("handleSendMessage dispatch added!");
} else {
  console.error("targetSend not found!");
}

// 2. handleSendMedia dispatch
const targetMedia = `      setMessages((prev) => {
        if (prev.some((m) => m.id === mapped.id)) {
          return prev.filter((m) => m.id !== localId);
        }
        return prev.map((m) => (m.id === localId ? mapped : m));
      });`;

const replacementMedia = `      setMessages((prev) => {
        if (prev.some((m) => m.id === mapped.id)) {
          return prev.filter((m) => m.id !== localId);
        }
        return prev.map((m) => (m.id === localId ? mapped : m));
      });
      window.dispatchEvent(new Event("ghost:messages_changed"));`;

if (content.includes(targetMedia)) {
  content = content.replace(targetMedia, replacementMedia);
  console.log("handleSendMedia dispatch added!");
} else {
  console.error("targetMedia not found!");
}

// 3. handleEditMessage dispatch
const targetEdit = `      if (res.ok) {
        const updated = await res.json();
        setMessages((prev) => prev.map((m) => m.id === messageId ? mapDbMessage(updated) : m));
        setEditingMessage(null);
        setMessageText("");`;

const replacementEdit = `      if (res.ok) {
        const updated = await res.json();
        setMessages((prev) => prev.map((m) => m.id === messageId ? mapDbMessage(updated) : m));
        setEditingMessage(null);
        setMessageText("");
        window.dispatchEvent(new Event("ghost:messages_changed"));`;

if (content.includes(targetEdit)) {
  content = content.replace(targetEdit, replacementEdit);
  console.log("handleEditMessage dispatch added!");
} else {
  console.error("targetEdit not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-main.tsx remaining dispatch updates done!");

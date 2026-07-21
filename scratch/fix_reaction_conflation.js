const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-main.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Fix optimistic reaction update
const targetOptimistic = `    // Local optimistic update for instant rendering feedback
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId) return m;
        const isOutgoing = m.sender === "user";
        return {
          ...m,
          reaction: isOutgoing ? emoji : m.reaction,
          aiReaction: isOutgoing ? m.aiReaction : emoji
        };
      })
    );`;

const replacementOptimistic = `    // Local optimistic update for instant rendering feedback
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId) return m;
        return {
          ...m,
          reaction: emoji
        };
      })
    );`;

if (content.includes(targetOptimistic)) {
  content = content.replace(targetOptimistic, replacementOptimistic);
  console.log("Optimistic reaction updates fixed!");
} else {
  console.error("Target optimistic block not found!");
}

// 2. Add senderName to replyToVal inside mapDbMessage
const targetMapDb = `    let replyToVal = undefined;
    if (dbMsg.reply_to) {
      const isRepliedOutgoing = dbMsg.reply_to.sender_id === (shadowUserId || currentUser.id);
      replyToVal = {
        id: dbMsg.reply_to.id,
        content: dbMsg.reply_to.content || "",
        sender: isRepliedOutgoing ? "user" as const : "ai" as const
      };
    } else if (dbMsg.reply_to_id && allMessages) {
      const parent = allMessages.find(m => m.id === dbMsg.reply_to_id);
      if (parent) {
        replyToVal = {
          id: parent.id,
          content: parent.content,
          sender: parent.sender
        };
      }
    }`;

const replacementMapDb = `    let replyToVal = undefined;
    if (dbMsg.reply_to) {
      const isRepliedOutgoing = dbMsg.reply_to.sender_id === (shadowUserId || currentUser.id);
      replyToVal = {
        id: dbMsg.reply_to.id,
        content: dbMsg.reply_to.content || "",
        sender: isRepliedOutgoing ? "user" as const : "ai" as const,
        senderName: isRepliedOutgoing ? "You" : recipient.name
      };
    } else if (dbMsg.reply_to_id && allMessages) {
      const parent = allMessages.find(m => m.id === dbMsg.reply_to_id);
      if (parent) {
        replyToVal = {
          id: parent.id,
          content: parent.content,
          sender: parent.sender,
          senderName: parent.sender === "user" ? "You" : recipient.name
        };
      }
    }`;

if (content.includes(targetMapDb)) {
  content = content.replace(targetMapDb, replacementMapDb);
  console.log("Database mapping of replyToVal senderName updated!");
} else {
  console.error("Target mapDb block not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-main.tsx reaction conflation fix complete!");

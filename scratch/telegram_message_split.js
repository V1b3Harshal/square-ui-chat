const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-main.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// Replace the entire handleSendMessage block
const targetBlock = `  // 5. Send Message (text and/or image)
  const handleSendMessage = async (text: string, replyTo?: ReplyTo) => {
    if (!text.trim() && !imageUrl) return;
    if (!conversationId) return;

    // Local optimistic update for speedy UI feel
    const localId = \`temp-\${Date.now()}\`;
    const optimisticMessage: Message = {
      id: localId,
      content: text,
      sender: "user",
      timestamp: new Date(),
      imageUrl: imageUrl || undefined,
      replyTo: replyTo || undefined
    };
    setMessages((prev) => [...prev, optimisticMessage]);
    setMessageText("");
    setImageUrl(null);

    try {
      let finalFileUrl = imageUrl;
      
      // If we have a base64 image, upload it first
      if (imageUrl && imageUrl.startsWith("data:")) {
        const mimeMatch = imageUrl.match(/data:([^;]+);base64,(.+)/);
        if (mimeMatch) {
          const [, mime, b64] = mimeMatch;
          const ext = mime.split("/")[1] || "jpg";
          
          const binary = atob(b64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
          const blob = new Blob([bytes], { type: mime });
          
          finalFileUrl = await uploadToImageKit(blob, \`chat_\${Date.now()}.\${ext}\`);
        }
      }

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: \`Bearer \${sessionToken}\`,
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }

      const res = await fetch("/api/chat/messages", {
        method: "POST",
        headers,
        body: JSON.stringify({
          conversationId,
          content: text || null,
          type: finalFileUrl ? "image" : "text",
          fileUrl: finalFileUrl || null,
          replyToId: replyTo?.id || null
        })
      });

      if (!res.ok) throw new Error("Send failed");
      const savedMsg = await res.json();
      
      // Replace optimistic message with actual db message (or filter out if already received via Realtime)
      setMessages((prev) => {
        const mapped = mapDbMessage(savedMsg, prev);
        if (prev.some((m) => m.id === mapped.id)) {
          return prev.filter((m) => m.id !== localId);
        }
        return prev.map((m) => m.id === localId ? mapped : m);
      });
    } catch (err) {
      console.error("Failed to send message:", err);
      // Remove optimistic message on error
      setMessages((prev) => prev.filter((m) => m.id !== localId));
      alert("Failed to send message. Please try again.");
    }
  };`;

const replacementBlock = `  // Helper to send a single segmented message
  const sendSingleMessage = async (msgText: string, fileUrl: string | null, reply?: ReplyTo) => {
    const localId = \`temp-\${Date.now()}-\${Math.random().toString(36).substr(2, 9)}\`;
    const optimisticMessage: Message = {
      id: localId,
      content: msgText,
      sender: "user",
      timestamp: new Date(),
      imageUrl: fileUrl || undefined,
      replyTo: reply || undefined
    };
    setMessages((prev) => [...prev, optimisticMessage]);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: \`Bearer \${sessionToken}\`,
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }

      const res = await fetch("/api/chat/messages", {
        method: "POST",
        headers,
        body: JSON.stringify({
          conversationId,
          content: msgText || null,
          type: fileUrl ? "image" : "text",
          fileUrl: fileUrl || null,
          replyToId: reply?.id || null
        })
      });

      if (!res.ok) throw new Error("Send failed");
      const savedMsg = await res.json();
      const mapped = mapDbMessage(savedMsg);
      setMessages((prev) => {
        if (prev.some((m) => m.id === mapped.id)) {
          return prev.filter((m) => m.id !== localId);
        }
        return prev.map((m) => m.id === localId ? mapped : m);
      });
    } catch (error) {
      console.error("Failed to send segment:", error);
      setMessages((prev) => prev.filter((m) => m.id !== localId));
    }
  };

  // 5. Send Message (with automatic character limit splitting)
  const handleSendMessage = async (text: string, replyTo?: ReplyTo) => {
    if (!text.trim() && !imageUrl) return;
    if (!conversationId) return;

    // Reset input fields immediately
    setMessageText("");
    setImageUrl(null);

    let finalFileUrl = imageUrl;
    
    // Process image upload if base64
    if (imageUrl && imageUrl.startsWith("data:")) {
      try {
        const mimeMatch = imageUrl.match(/data:([^;]+);base64,(.+)/);
        if (mimeMatch) {
          const [, mime, b64] = mimeMatch;
          const ext = mime.split("/")[1] || "jpg";
          
          const binary = atob(b64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
          const blob = new Blob([bytes], { type: mime });
          
          finalFileUrl = await uploadToImageKit(blob, \`chat_\${Date.now()}.\${ext}\`);
        }
      } catch (err) {
        console.error("Image upload failed:", err);
        return;
      }
    }

    const CHUNK_LIMIT = 400;
    if (text.length > CHUNK_LIMIT) {
      // Partition text into 400 character blocks
      const chunks: string[] = [];
      for (let i = 0; i < text.length; i += CHUNK_LIMIT) {
        chunks.push(text.slice(i, i + CHUNK_LIMIT));
      }

      // First segment gets the image/reply context attached
      await sendSingleMessage(chunks[0], finalFileUrl, replyTo);

      // Subsequent segments are sent text-only, sequentially with a slight database write delay
      for (let k = 1; k < chunks.length; k++) {
        await new Promise((resolve) => setTimeout(resolve, 150));
        await sendSingleMessage(chunks[k], null);
      }
    } else {
      await sendSingleMessage(text, finalFileUrl, replyTo);
    }
  };`;

if (content.includes(targetBlock)) {
  content = content.replace(targetBlock, replacementBlock);
  console.log("handleSendMessage split logic applied!");
} else {
  console.error("Target send message block not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-main.tsx message split complete!");

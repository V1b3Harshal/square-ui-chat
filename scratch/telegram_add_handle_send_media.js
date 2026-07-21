const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-main.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Declare handleSendMedia right after handleVoiceSend
const targetHandleVoiceSend = `      alert("Failed to upload voice note.");
    }
  };`;

const handleSendMediaCode = `      alert("Failed to upload voice note.");
    }
  };

  // Send Image/Video Note media via custom ImageKit and view-once fields
  const handleSendMedia = async (
    base64Data: string,
    type: "image" | "video_note",
    caption?: string,
    viewOnce?: boolean,
    replyTo?: any
  ) => {
    if (!conversationId) return;

    // Convert base64 data to blob
    let mime = type === "image" ? "image/jpeg" : "video/webm";
    let b64 = base64Data;
    const mimeMatch = base64Data.match(/data:([^;]+);base64,(.+)/);
    if (mimeMatch) {
      mime = mimeMatch[1];
      b64 = mimeMatch[2];
    }
    const ext = mime.split("/")[1] || (type === "image" ? "jpg" : "webm");

    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mime });

    // Local optimistic message
    const localId = \`temp-\${Date.now()}\`;
    const blobUrl = URL.createObjectURL(blob);
    const optimisticMessage: Message = {
      id: localId,
      content: caption || "",
      sender: "user",
      timestamp: new Date(),
      imageUrl: type === "image" ? blobUrl : undefined,
      videoUrl: type === "video_note" ? blobUrl : undefined,
      type,
      viewOnce: viewOnce || false,
      isOpened: false,
      replyTo: replyTo || undefined
    };
    setMessages((prev) => [...prev, optimisticMessage]);

    try {
      // 1. Authenticate upload
      const authRes = await fetch("/api/imagekit-auth");
      if (!authRes.ok) throw new Error("Storage credentials unavailable");
      const authData = await authRes.json();

      // 2. Post directly to ImageKit
      const formData = new FormData();
      formData.append("file", blob);
      formData.append("fileName", \`\${type}_\${Date.now()}.\${ext}\`);
      formData.append("signature", authData.signature);
      formData.append("expire", authData.expire.toString());
      formData.append("token", authData.token);
      formData.append("publicKey", process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY || "public_l1vC4sX7+6rF8Lsz57P/9s=");

      const uploadRes = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
        method: "POST",
        body: formData,
      });

      if (!uploadRes.ok) throw new Error("File upload failed");
      const uploadData = await uploadRes.json();
      const fileUrl = uploadData.url;
      const fileId = uploadData.fileId; // Save for view-once deletion on server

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
          content: caption || null,
          type,
          fileUrl,
          replyToId: replyTo?.id || null,
          viewOnce: viewOnce || false,
          payload: { fileId }
        })
      });

      if (!res.ok) throw new Error("Send failed");
      const savedMsg = await res.json();
      const mapped = mapDbMessage(savedMsg);

      setMessages((prev) => {
        if (prev.some((m) => m.id === mapped.id)) {
          return prev.filter((m) => m.id !== localId);
        }
        return prev.map((m) => (m.id === localId ? mapped : m));
      });
    } catch (err) {
      console.error("[send-media] Failed:", err);
      setMessages((prev) => prev.filter((m) => m.id !== localId));
      alert("Failed to send attachment.");
    }
  };`;

if (content.includes(targetHandleVoiceSend)) {
  content = content.replace(targetHandleVoiceSend, handleSendMediaCode);
  console.log("handleSendMedia declared in chat-main.tsx!");
} else {
  console.error("Could not find target handleVoiceSend block!");
}

// 2. Add onSendMedia to ChatConversationView instantiating props
const targetConversView = `          <ChatConversationView
            currentUser={currentUser}
            messages={messages}
            message={messageText}
            onMessageChange={setMessageText}
            onSend={handleSendMessage}
            onReset={onCloseChat || onLogout}
            imageUrl={imageUrl}
            onImageChange={setImageUrl}
            onVoiceSend={handleVoiceSend}`;

const replacementConversView = `          <ChatConversationView
            currentUser={currentUser}
            messages={messages}
            message={messageText}
            onMessageChange={setMessageText}
            onSend={handleSendMessage}
            onSendMedia={handleSendMedia}
            onReset={onCloseChat || onLogout}
            imageUrl={imageUrl}
            onImageChange={setImageUrl}
            onVoiceSend={handleVoiceSend}`;

if (content.includes(targetConversView)) {
  content = content.replace(targetConversView, replacementConversView);
  console.log("onSendMedia prop added to ChatConversationView!");
} else {
  console.error("Could not find ChatConversationView instantiation block!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-main.tsx handles send media updates complete!");

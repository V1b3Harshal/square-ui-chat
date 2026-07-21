const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-main.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Update handleVoiceSend definition and body
const targetVoiceSend = `  // 5. Send Voice Notes
  const handleVoiceSend = async (audioBase64: string, mimeType: string, replyTo?: ReplyTo) => {
    if (!conversationId) return;

    // Convert base64 voice note to blob
    const binary = atob(audioBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const ext = mimeType.includes("ogg") ? "ogg" : "webm";
    const blob = new Blob([bytes], { type: mimeType });

    const localId = \`temp-\${Date.now()}\`;
    const optimisticMessage: Message = {
      id: localId,
      content: "",
      sender: "user",
      timestamp: new Date(),
      audioUrl: URL.createObjectURL(blob),
      replyTo: replyTo || undefined
    };
    setMessages((prev) => [...prev, optimisticMessage]);

    try {
      // Upload voice note directly to ImageKit
      const fileUrl = await uploadToImageKit(blob, \`voice_\${Date.now()}.\${ext}\`);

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
          type: "voice",
          fileUrl,
          replyToId: replyTo?.id || null
        })
      });`;

const replacementVoiceSend = `  // 5. Send Voice Notes
  const handleVoiceSend = async (
    audioBase64: string,
    mimeType: string,
    replyTo?: ReplyTo,
    viewOnce?: boolean,
    expiresIn?: number
  ) => {
    if (!conversationId) return;

    // Convert base64 voice note to blob
    const binary = atob(audioBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const ext = mimeType.includes("ogg") ? "ogg" : "webm";
    const blob = new Blob([bytes], { type: mimeType });

    const localId = \`temp-\${Date.now()}\`;
    const optimisticMessage: Message = {
      id: localId,
      content: "",
      sender: "user",
      timestamp: new Date(),
      audioUrl: URL.createObjectURL(blob),
      viewOnce: viewOnce || false,
      replyTo: replyTo || undefined
    };
    setMessages((prev) => [...prev, optimisticMessage]);

    try {
      // Upload voice note directly to ImageKit
      const fileUrl = await uploadToImageKit(blob, \`voice_\${Date.now()}.\${ext}\`);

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
          type: "voice",
          fileUrl,
          replyToId: replyTo?.id || null,
          viewOnce: viewOnce || false,
          payload: { expiresIn }
        })
      });`;

if (content.includes(targetVoiceSend)) {
  content = content.replace(targetVoiceSend, replacementVoiceSend);
  console.log("handleVoiceSend updated!");
} else {
  console.error("targetVoiceSend not found!");
}

// 2. Update handleSendMedia definition and body
const targetSendMedia = `  // Send Image/Video Note media via custom ImageKit and view-once fields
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
      });`;

const replacementSendMedia = `  // Send Image/Video Note media via custom ImageKit and view-once fields
  const handleSendMedia = async (
    base64Data: string,
    type: "image" | "video_note",
    caption?: string,
    viewOnce?: boolean,
    replyTo?: any,
    expiresIn?: number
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
          payload: { fileId, expiresIn }
        })
      });`;

if (content.includes(targetSendMedia)) {
  content = content.replace(targetSendMedia, replacementSendMedia);
  console.log("handleSendMedia updated!");
} else {
  console.error("targetSendMedia not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-main.tsx send actions updated successfully!");

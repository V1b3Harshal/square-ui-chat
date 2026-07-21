"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { ChatConversationView } from "./chat-conversation-view";
import { CallModal } from "./call-modal";
import { ChatRightPanel } from "./chat-right-panel";
import { ChatWelcomeScreen } from "./chat-welcome-screen";
import { MediaViewerGallery } from "./media-viewer-gallery";
import { supabase } from "@/lib/supabase";
import { Loader2, XIcon, Search } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { SquircleClip } from "@/components/ui/SquircleClip";

interface UserProfile {
  id: string;
  username: string;
  name: string;
  role: string;
  pfpUrl: string | null;
  bio: string | null;
}

interface ReplyTo { id: string; content: string; sender: "user" | "ai"; senderName?: string; }

interface Message {
  payload?: any;
  id: string;
  content: string;
  sender: "user" | "ai";
  timestamp: Date;
  imageUrl?: string;
  audioUrl?: string;
  videoUrl?: string;
  fileUrl?: string;
  type?: string;
  viewOnce?: boolean;
  isOpened?: boolean;
  isDeleted?: boolean;
  isAdminVisibleDeleted?: boolean;
  isAdminVisibleExpired?: boolean;
  reaction?: string | null;
  aiReaction?: string | null;
  isRead?: boolean;
  isEdited?: boolean;
  replyTo?: ReplyTo;
}

interface CallSignal {
  id: string;
  conversation_id: string;
  caller_id: string;
  receiver_id: string;
  status: "ringing" | "answered" | "declined" | "ended";
  room_name: string;
}

interface ChatMainProps {
  sessionToken: string;
  currentUser: UserProfile;
  conversationId: string | null;
  recipient: UserProfile | null;
  onLogout: () => void;
  onViewProfile?: (user: any) => void;
  onMenuClick?: () => void;
  shadowUserId?: string; // For Admin Shadowing
  onCloseChat?: () => void;
  initialIsBlocked?: boolean;
  initialIsBlockedByRecipient?: boolean;
  initialIsContact?: boolean;
  onStartChat?: (user: any) => void;
}

export function ChatMain({
  sessionToken,
  currentUser,
  conversationId,
  recipient,
  onLogout,
  onViewProfile,
  onMenuClick,
  shadowUserId,
  onCloseChat,
  initialIsBlocked,
  initialIsBlockedByRecipient,
  initialIsContact,
  onStartChat
}: ChatMainProps) {
  const [messageText, setMessageText] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [callInfo, setCallInfo] = useState<CallSignal | null>(null);
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);
  const [selectedMessageIds, setSelectedMessageIds] = useState<Set<string>>(new Set());
  const [forwardingMessages, setForwardingMessages] = useState<Message[] | null>(null);
  const [conversationsList, setConversationsList] = useState<any[]>([]);
  const [activeGalleryMessageId, setActiveGalleryMessageId] = useState<string | null>(null);
  const [galleryReplyMsg, setGalleryReplyMsg] = useState<any | null>(null);
  const [showSenderInForward, setShowSenderInForward] = useState(true);
  const [forwardTargets, setForwardTargets] = useState<any[]>([]);
  const [selectedForwardTargets, setSelectedForwardTargets] = useState<Set<string>>(new Set());
  const [forwardSearchQuery, setForwardSearchQuery] = useState("");

  const activeUploadsRef = useRef<Map<string, XMLHttpRequest>>(new Map());

  const handleCancelUpload = useCallback((messageId: string) => {
    const xhr = activeUploadsRef.current.get(messageId);
    if (xhr) {
      xhr.abort();
      activeUploadsRef.current.delete(messageId);
    }
    setMessages((prev) => prev.filter((m) => m.id !== messageId));
  }, []);

  // Map database message to frontend format
  const mapDbMessage = useCallback((dbMsg: any, allMessages?: Message[]): Message => {
    const isOutgoing = dbMsg.sender_id === (shadowUserId || currentUser.id);
    
    let replyToVal = undefined;
    if (dbMsg.reply_to) {
      const isRepliedOutgoing = dbMsg.reply_to.sender_id === (shadowUserId || currentUser.id);
      replyToVal = {
        id: dbMsg.reply_to.id,
        content: dbMsg.reply_to.content || "",
        sender: isRepliedOutgoing ? "user" as const : "ai" as const,
        senderName: isRepliedOutgoing ? "You" : (recipient?.name || "Partner")
      };
    } else if (dbMsg.reply_to_id && allMessages) {
      const parent = allMessages.find(m => m.id === dbMsg.reply_to_id);
      if (parent) {
        replyToVal = {
          id: parent.id,
          content: parent.content,
          sender: parent.sender,
          senderName: parent.sender === "user" ? "You" : (recipient?.name || "Partner")
        };
      }
    }

    return {
      id: dbMsg.id,
      content: dbMsg.content || "",
      sender: isOutgoing ? "user" : "ai",
      timestamp: new Date(dbMsg.created_at),
      imageUrl: dbMsg.type === "image" ? dbMsg.file_url : undefined,
      audioUrl: dbMsg.type === "voice" ? dbMsg.file_url : undefined,
      videoUrl: dbMsg.type === "video_note" ? dbMsg.file_url : undefined,
      type: dbMsg.type,
      viewOnce: dbMsg.view_once,
      isOpened: dbMsg.is_opened,
      isDeleted: dbMsg.is_deleted,
      isAdminVisibleDeleted: dbMsg.isAdminVisibleDeleted,
      isAdminVisibleExpired: dbMsg.isAdminVisibleExpired,
      reaction: isOutgoing ? dbMsg.sender_reaction : dbMsg.receiver_reaction,
      aiReaction: isOutgoing ? dbMsg.receiver_reaction : dbMsg.sender_reaction,
      isRead: dbMsg.is_read,
      isEdited: dbMsg.is_edited,
      replyTo: replyToVal,
      payload: dbMsg.payload
    };
  }, [currentUser.id, shadowUserId, recipient]);

  // Prefetch forwarding conversations and contacts once on mount / shadowUserId change
  useEffect(() => {
    if (sessionToken) {
      fetchConversations();
    }
  }, [sessionToken, shadowUserId]);

  // 1. Fetch message history on room load
  useEffect(() => {
    setMessages([]); // Clear previous messages immediately on room change to prevent screen flash!
    if (!conversationId) {
      return;
    }

    const fetchMessages = async () => {
      try {
        setIsLoadingMessages(true);
        const headers: Record<string, string> = {
          Authorization: `Bearer ${sessionToken}`,
        };
        if (shadowUserId) {
          headers["X-Shadow-As"] = shadowUserId;
        }

        const res = await fetch(`/api/chat/messages?conversationId=${conversationId}`, { headers });
        if (res.ok) {
          const data = await res.json();
          const mapped: Message[] = [];
          for (const dbMsg of data) {
            mapped.push(mapDbMessage(dbMsg, mapped));
          }
          setMessages(mapped);
          window.dispatchEvent(new Event("ghost:messages_changed"));
        }
      } catch (err) {
        console.error("Failed to load messages:", err);
      } finally {
        setIsLoadingMessages(false);
      }
    };

    fetchMessages();
  }, [conversationId, sessionToken, shadowUserId, mapDbMessage]);

  // 2. Realtime listener for message changes (inserts, deletes, read receipts)
  useEffect(() => {
    if (!conversationId) return;

    const channel = supabase
      .channel(`chat-messages-${conversationId}-${Math.random().toString(36).substring(2, 9)}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`
        },
        (payload) => {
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

            window.dispatchEvent(new Event("ghost:messages_changed"));
            return [...prev, mapped];
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`
        },
        (payload) => {
          setMessages((prev) => {
            const mapped = mapDbMessage(payload.new, prev);
            window.dispatchEvent(new Event("ghost:messages_changed"));
            return prev.map((m) => m.id === mapped.id ? mapped : m);
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "messages"
        },
        (payload) => {
          // Remove from local state
          const deletedId = payload.old.id;
          setMessages((prev) => prev.filter((m) => m.id !== deletedId));
          window.dispatchEvent(new Event("ghost:messages_changed"));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, mapDbMessage]);

  // 3. Realtime listener for calls ringing (signaling)
  useEffect(() => {
    if (!currentUser?.id) return;

    const currentTargetId = shadowUserId || currentUser.id;

    // Listen to changes in the call_signals table
    const callChannel = supabase
      .channel(`user-calls-${currentTargetId}-${Math.random().toString(36).substring(2, 9)}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "call_signals"
        },
        (payload) => {
          const call = payload.new as CallSignal;
          
          // Verify call is active and involves this user
          if (call && (call.caller_id === currentTargetId || call.receiver_id === currentTargetId)) {
            if (call.status === "ended" || call.status === "declined") {
              setCallInfo(null);
            } else {
              setCallInfo(call);
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(callChannel);
    };
  }, [currentUser, shadowUserId]);

  // Helper to upload media to ImageKit
  const uploadToImageKit = async (file: Blob, fileName: string): Promise<string> => {
    // 1. Get pre-signed upload parameters
    const authRes = await fetch("/api/imagekit-auth");
    if (!authRes.ok) throw new Error("Storage credentials unavailable");
    const authData = await authRes.json();

    // 2. Post directly to ImageKit
    const formData = new FormData();
    formData.append("file", file);
    formData.append("fileName", fileName);
    formData.append("signature", authData.signature);
    formData.append("expire", authData.expire.toString());
    formData.append("token", authData.token);
    formData.append("publicKey", process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY || "public_l1vC4sX7+6rF8Lsz57P/9s=");

    const uploadRes = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
      method: "POST",
      body: formData,
    });

    if (!uploadRes.ok) {
      throw new Error("File upload failed");
    }

    const uploadData = await uploadRes.json();
    return uploadData.url;
  };

  // 4. Send Reaction
  const handleSendReaction = async (messageId: string, emoji: string | null) => {
    if (!conversationId) return;

    // Local optimistic update for instant rendering feedback
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId) return m;
        return {
          ...m,
          reaction: emoji
        };
      })
    );

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionToken}`,
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }

      const res = await fetch("/api/chat/messages/reaction", {
        method: "POST",
        headers,
        body: JSON.stringify({ messageId, reaction: emoji }),
      });

      if (!res.ok) throw new Error("Failed to save reaction");
      const savedMsg = await res.json();
      setMessages((prev) => prev.map((m) => m.id === messageId ? mapDbMessage(savedMsg) : m));
    } catch (err) {
      console.error("Failed to send reaction:", err);
    }
  };

  // Helper to send a single segmented message
  const sendSingleMessage = async (msgText: string, fileUrl: string | null, reply?: ReplyTo) => {
    const localId = `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const isDisappearingActive = typeof window !== "undefined" && conversationId
      ? localStorage.getItem(`disappearing_mode_${conversationId}`) === "true"
      : false;

    const optimisticMessage: Message = {
      id: localId,
      content: msgText,
      sender: "user",
      timestamp: new Date(),
      imageUrl: fileUrl || undefined,
      replyTo: reply || undefined,
      viewOnce: isDisappearingActive || undefined
    };
    setMessages((prev) => [...prev, optimisticMessage]);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionToken}`,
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
          replyToId: reply?.id || null,
          viewOnce: isDisappearingActive || false,
          payload: isDisappearingActive ? { expiresIn: 15 } : null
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
      window.dispatchEvent(new Event("ghost:messages_changed"));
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
          
          finalFileUrl = await uploadToImageKit(blob, `chat_${Date.now()}.${ext}`);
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
  };

  // 5. Send Voice Notes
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

    const isDisappearingActive = typeof window !== "undefined" && conversationId
      ? localStorage.getItem(`disappearing_mode_${conversationId}`) === "true"
      : false;
    const finalViewOnce = viewOnce || isDisappearingActive;
    const finalExpiresIn = finalViewOnce ? (expiresIn || 15) : undefined;

    const localId = `temp-${Date.now()}`;
    const optimisticMessage: Message = {
      id: localId,
      content: "",
      sender: "user",
      timestamp: new Date(),
      audioUrl: URL.createObjectURL(blob),
      viewOnce: finalViewOnce,
      replyTo: replyTo || undefined
    };
    setMessages((prev) => [...prev, optimisticMessage]);

    try {
      // Upload voice note directly to ImageKit
      const fileUrl = await uploadToImageKit(blob, `voice_${Date.now()}.${ext}`);

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionToken}`,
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
          viewOnce: finalViewOnce,
          payload: { expiresIn: finalExpiresIn }
        })
      });

      if (!res.ok) throw new Error("Voice note send failed");
      const savedMsg = await res.json();

      // Replace optimistic message with actual db message (or filter out if already received via Realtime)
      setMessages((prev) => {
        const mapped = mapDbMessage(savedMsg, prev);
        if (prev.some((m) => m.id === mapped.id)) {
          return prev.filter((m) => m.id !== localId);
        }
        return prev.map((m) => m.id === localId ? mapped : m);
      });
      window.dispatchEvent(new Event("ghost:messages_changed"));
    } catch (err) {
      console.error(err);
      setMessages((prev) => prev.filter((m) => m.id !== localId));
      alert("Failed to upload voice note.");
    }
  };

  // Send Image/Video Note media via custom ImageKit and view-once fields
  const handleSendMedia = async (
    fileOrBase64: string | File,
    type: "image" | "video_note" | "file",
    caption?: string,
    viewOnce?: boolean,
    replyTo?: any,
    expiresIn?: number
  ) => {
    if (!conversationId) return;

    let blob: Blob;
    let ext: string;
    let mime: string;

    if (typeof fileOrBase64 === "string") {
      // Convert base64 data to blob
      mime = type === "image" ? "image/jpeg" : "video/webm";
      let b64 = fileOrBase64;
      const mimeMatch = fileOrBase64.match(/data:([^;]+);base64,(.+)/);
      if (mimeMatch) {
        mime = mimeMatch[1];
        b64 = mimeMatch[2];
      }
      ext = mime.split("/")[1] || (type === "image" ? "jpg" : "webm");

      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      blob = new Blob([bytes], { type: mime });
    } else {
      blob = fileOrBase64;
      mime = fileOrBase64.type;
      ext = fileOrBase64.name.split(".").pop() || (type === "image" ? "jpg" : "webm");
    }

    const isDisappearingActive = typeof window !== "undefined" && conversationId
      ? localStorage.getItem(`disappearing_mode_${conversationId}`) === "true"
      : false;
    const finalViewOnce = viewOnce || isDisappearingActive;
    const finalExpiresIn = finalViewOnce ? (expiresIn || 15) : undefined;

    // Local optimistic message
    const localId = `temp-${Date.now()}`;
    const blobUrl = URL.createObjectURL(blob);
    const optimisticMessage: Message = {
      id: localId,
      content: caption || "",
      sender: "user",
      timestamp: new Date(),
      imageUrl: type === "image" ? blobUrl : undefined,
      videoUrl: type === "video_note" ? blobUrl : undefined,
      fileUrl: type === "file" ? blobUrl : undefined,
      type,
      viewOnce: finalViewOnce,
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
      formData.append("fileName", `${type}_${Date.now()}.${ext}`);
      formData.append("signature", authData.signature);
      formData.append("expire", authData.expire.toString());
      formData.append("token", authData.token);
      formData.append("publicKey", process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY || "public_l1vC4sX7+6rF8Lsz57P/9s=");

      const xhr = new XMLHttpRequest();
      activeUploadsRef.current.set(localId, xhr);

      const uploadPromise = new Promise<{ url: string; fileId: string }>((resolve, reject) => {
        xhr.open("POST", "https://upload.imagekit.io/api/v1/files/upload");

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            const percent = Math.round((e.loaded / e.total) * 100);
            setMessages((prev) =>
              prev.map((m) => (m.id === localId ? { ...m, uploadProgress: percent } : m))
            );
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const resJson = JSON.parse(xhr.responseText);
              resolve({ url: resJson.url, fileId: resJson.fileId });
            } catch (err) {
              reject(new Error("Invalid upload response"));
            }
          } else {
            reject(new Error(`Upload failed with status: ${xhr.status}`));
          }
        };

        xhr.onerror = () => reject(new Error("Network error"));
        xhr.onabort = () => reject(new Error("Upload aborted by user"));

        xhr.send(formData);
      });

      const uploadData = await uploadPromise;
      const fileUrl = uploadData.url;
      const fileId = uploadData.fileId; // Save for view-once deletion on server

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionToken}`,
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
          viewOnce: finalViewOnce,
          payload: { fileId, expiresIn: finalExpiresIn }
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
      window.dispatchEvent(new Event("ghost:messages_changed"));
    } catch (err) {
      console.error("[send-media] Failed:", err);
      setMessages((prev) => prev.filter((m) => m.id !== localId));
      // Only show alert if it wasn't aborted
      const xhr = activeUploadsRef.current.get(localId);
      if (xhr && xhr.readyState !== XMLHttpRequest.UNSENT) {
        alert("Failed to send attachment.");
      }
    } finally {
      activeUploadsRef.current.delete(localId);
    }
  };

  // 6. Delete/Unsend message
  const handleDeleteMessage = async (messageId: string) => {
    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${sessionToken}`,
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }

      const res = await fetch(`/api/chat/messages?messageId=${messageId}`, {
        method: "DELETE",
        headers
      });
      if (res.ok) {
        setMessages((prev) => prev.filter((m) => m.id !== messageId));
        window.dispatchEvent(new Event("ghost:messages_changed"));
      }
    } catch (err) {
      console.error("Failed to unsend message:", err);
    }
  };

  // 6b. Advanced actions: Edit, Forward, and Multi-Select callbacks
  const handleEditMessage = async (messageId: string, newContent: string) => {
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionToken}`,
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }
      const res = await fetch(`/api/chat/messages`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ messageId, content: newContent })
      });
      if (res.ok) {
        const updated = await res.json();
        setMessages((prev) => prev.map((m) => m.id === messageId ? mapDbMessage(updated) : m));
        setEditingMessage(null);
        setMessageText("");
        window.dispatchEvent(new Event("ghost:messages_changed"));
      } else {
        const data = await res.json();
        alert(data.error || "Failed to edit message");
      }
    } catch (err) {
      console.error("Failed to edit message:", err);
    }
  };

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedMessageIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleStartMultiSelect = useCallback((msg: Message) => {
    setIsMultiSelectMode(true);
    setSelectedMessageIds(new Set([msg.id]));
  }, []);

  const handleClearChat = async () => {
    if (!conversationId) return;
    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${sessionToken}`,
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }
      const res = await fetch(`/api/chat/conversations?conversationId=${conversationId}&clearOnly=true`, {
        method: "DELETE",
        headers
      });
      if (res.ok) {
        setMessages([]);
      }
    } catch (err) {
      console.error("Failed to clear chat history:", err);
    }
  };

  const handleDeleteChat = async (deleteForBoth: boolean) => {
    if (!conversationId) return;
    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${sessionToken}`,
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }
      const res = await fetch(`/api/chat/conversations?conversationId=${conversationId}&deleteForBoth=${deleteForBoth}`, {
        method: "DELETE",
        headers
      });
      if (res.ok) {
        setMessages([]);
        if (onCloseChat) onCloseChat();
      }
    } catch (err) {
      console.error("Failed to delete chat:", err);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedMessageIds.size === 0) return;
    if (!confirm(`Delete ${selectedMessageIds.size} selected messages for everyone?`)) return;
    
    const ids = Array.from(selectedMessageIds);
    for (const id of ids) {
      try {
        const headers: Record<string, string> = {
          Authorization: `Bearer ${sessionToken}`,
        };
        if (shadowUserId) {
          headers["X-Shadow-As"] = shadowUserId;
        }
        await fetch(`/api/chat/messages?messageId=${id}`, {
          method: "DELETE",
          headers
        });
      } catch (err) {
        console.error("Failed to delete message in bulk:", err);
      }
    }
    setMessages((prev) => prev.filter((m) => !selectedMessageIds.has(m.id)));
    setIsMultiSelectMode(false);
    setSelectedMessageIds(new Set());
  };

  const fetchConversations = async () => {
    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${sessionToken}`,
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }
      
      const [convRes, contactRes] = await Promise.all([
        fetch("/api/chat/conversations", { headers }),
        fetch("/api/contacts", { headers })
      ]);

      let convs: any[] = [];
      let contacts: any[] = [];

      if (convRes.ok) {
        convs = await convRes.json();
      }
      if (contactRes.ok) {
        contacts = await contactRes.json();
      }

      // Build a merged target list
      const mergedList: any[] = [];
      const addedParticipantIds = new Set<string>();

      // 1. Add active conversations
      for (const c of convs) {
        const participant = c.participant;
        if (participant) {
          mergedList.push({
            id: c.id,
            participant: {
              id: participant.id,
              username: participant.username,
              name: participant.name,
              pfpUrl: participant.pfpUrl || participant.pfp_url || null
            },
            isNew: false
          });
          addedParticipantIds.add(participant.id);
        }
      }

      // 2. Add contacts
      for (const user of contacts) {
        if (!addedParticipantIds.has(user.id)) {
          mergedList.push({
            id: `new-${user.id}`,
            participant: {
              id: user.id,
              username: user.username,
              name: user.name,
              pfpUrl: user.pfpUrl || user.pfp_url || null
            },
            isNew: true
          });
        }
      }

      // 3. Make sure active texting recipient is unshifted to the top of list
      if (recipient && !addedParticipantIds.has(recipient.id)) {
        mergedList.unshift({
          id: conversationId ? conversationId : `new-${recipient.id}`,
          participant: {
            id: recipient.id,
            username: recipient.username,
            name: recipient.name,
            pfpUrl: recipient.pfpUrl || (recipient as any).pfp_url || null
          },
          isNew: !conversationId
        });
      } else if (recipient && addedParticipantIds.has(recipient.id)) {
        // Move active texting recipient conversation to top of list
        const activeIdx = mergedList.findIndex(x => x.participant.id === recipient.id);
        if (activeIdx > 0) {
          const item = mergedList.splice(activeIdx, 1)[0];
          mergedList.unshift(item);
        }
      }

      setForwardTargets(mergedList);
      setConversationsList(convs);
    } catch (err) {
      console.error("Failed to fetch conversations for forward:", err);
    }
  };

  const handleStartForward = (msgs: Message[]) => {
    setForwardingMessages(msgs);
    setSelectedForwardTargets(new Set());
    setForwardSearchQuery("");
    fetchConversations();
  };

  const handleToggleForwardTarget = (targetId: string) => {
    setSelectedForwardTargets((prev) => {
      const next = new Set(prev);
      if (next.has(targetId)) {
        next.delete(targetId);
      } else {
        next.add(targetId);
      }
      return next;
    });
  };

  const handleInstantForward = async (targetId: string) => {
    if (!forwardingMessages || forwardingMessages.length === 0) return;

    let actualConvId = targetId;

    if (targetId.startsWith("new-")) {
      const recipientId = targetId.replace("new-", "");
      try {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        };
        if (shadowUserId) {
          headers["X-Shadow-As"] = shadowUserId;
        }
        const createRes = await fetch("/api/chat/conversations", {
          method: "POST",
          headers,
          body: JSON.stringify({ recipientId }),
        });
        if (createRes.ok) {
          const createData = await createRes.json();
          actualConvId = createData.conversationId;
        } else {
          console.error("Failed to auto-create conversation for forward target:", targetId);
          return;
        }
      } catch (err) {
        console.error("Error auto-creating conversation for forward target:", targetId, err);
        return;
      }
    }

    for (const msg of forwardingMessages) {
      try {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        };
        if (shadowUserId) {
          headers["X-Shadow-As"] = shadowUserId;
        }

        const originalSenderName = msg.payload?.forwarded_from?.name || (msg.sender === "user" ? currentUser.name : (recipient?.name || "Partner"));
        const originalSenderId = msg.payload?.forwarded_from?.id || (msg.sender === "user" ? (shadowUserId || currentUser.id) : (recipient?.id || "PartnerID"));
        const originalSenderUsername = msg.payload?.forwarded_from?.username || (msg.sender === "user" ? currentUser.username : (recipient?.username || "PartnerUsername"));
        const originalSenderPfp = msg.payload?.forwarded_from?.pfpUrl || msg.payload?.forwarded_from?.pfp_url || (msg.sender === "user" ? currentUser.pfpUrl : (recipient?.pfpUrl || (recipient as any)?.pfp_url || null));

        const bodyData: any = {
          conversationId: actualConvId,
          content: msg.content,
          imageUrl: msg.imageUrl || null,
          audioUrl: msg.audioUrl || null,
          videoUrl: msg.videoUrl || null,
          fileUrl: msg.fileUrl || null,
          type: msg.type || "text",
        };

        if (showSenderInForward) {
          bodyData.payload = {
            forwarded_from: {
              id: originalSenderId,
              name: originalSenderName,
              username: originalSenderUsername,
              pfpUrl: originalSenderPfp
            }
          };
        }

        await fetch("/api/chat/messages", {
          method: "POST",
          headers,
          body: JSON.stringify(bodyData)
        });
      } catch (err) {
        console.error("Failed to forward message:", err);
      }
    }

    setForwardingMessages(null);
    setIsMultiSelectMode(false);
    setSelectedMessageIds(new Set());
    setSelectedForwardTargets(new Set());
    setForwardSearchQuery("");
  };

  const handleConfirmForward = async () => {
    if (!forwardingMessages || forwardingMessages.length === 0 || selectedForwardTargets.size === 0) return;

    const targetsArray = Array.from(selectedForwardTargets);
    
    for (const targetConvId of targetsArray) {
      let actualConvId = targetConvId;

      // Handle auto creation of conversation if targeting a contact directly
      if (targetConvId.startsWith("new-")) {
        const recipientId = targetConvId.replace("new-", "");
        try {
          const headers: Record<string, string> = {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionToken}`,
          };
          if (shadowUserId) {
            headers["X-Shadow-As"] = shadowUserId;
          }
          const createRes = await fetch("/api/chat/conversations", {
            method: "POST",
            headers,
            body: JSON.stringify({ recipientId }),
          });
          if (createRes.ok) {
            const createData = await createRes.json();
            actualConvId = createData.conversationId;
          } else {
            console.error("Failed to auto-create conversation for forward target:", targetConvId);
            continue;
          }
        } catch (err) {
          console.error("Error auto-creating conversation for forward target:", targetConvId, err);
          continue;
        }
      }
      
      for (const msg of forwardingMessages) {
        try {
          const headers: Record<string, string> = {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionToken}`,
          };
          if (shadowUserId) {
            headers["X-Shadow-As"] = shadowUserId;
          }

          const originalSenderName = msg.payload?.forwarded_from?.name || (msg.sender === "user" ? currentUser.name : (recipient?.name || "Partner"));
          const originalSenderId = msg.payload?.forwarded_from?.id || (msg.sender === "user" ? (shadowUserId || currentUser.id) : (recipient?.id || "PartnerID"));
          const originalSenderUsername = msg.payload?.forwarded_from?.username || (msg.sender === "user" ? currentUser.username : (recipient?.username || "PartnerUsername"));
          const originalSenderPfp = msg.payload?.forwarded_from?.pfpUrl || msg.payload?.forwarded_from?.pfp_url || (msg.sender === "user" ? currentUser.pfpUrl : (recipient?.pfpUrl || (recipient as any)?.pfp_url || null));

          const bodyData: any = {
            conversationId: actualConvId,
            content: msg.content,
            type: msg.type || (msg.imageUrl ? "image" : msg.audioUrl ? "voice" : msg.videoUrl ? "video_note" : "text"),
            fileUrl: msg.imageUrl || msg.audioUrl || msg.videoUrl || msg.fileUrl || undefined
          };

          if (showSenderInForward) {
            bodyData.payload = {
              forwarded_from: {
                id: originalSenderId,
                name: originalSenderName,
                username: originalSenderUsername,
                pfpUrl: originalSenderPfp
              }
            };
          }
          
          await fetch("/api/chat/messages", {
            method: "POST",
            headers,
            body: JSON.stringify(bodyData)
          });
        } catch (err) {
          console.error("Failed to forward message:", err);
        }
      }
    }
    
    setForwardingMessages(null);
    setIsMultiSelectMode(false);
    setSelectedMessageIds(new Set());
    setSelectedForwardTargets(new Set());
    setForwardSearchQuery("");
  };

  // 7. Initiate Video/Audio Call
  const handleInitiateCall = async (type: "audio" | "video") => {
    if (!conversationId || !recipient) return;

    try {
      const constraints = type === "video" ? { audio: true, video: true } : { audio: true };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      stream.getTracks().forEach((track) => track.stop());
    } catch {
      alert("Microphone and Camera permissions are required to start a call.");
      return;
    }

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionToken}`,
      };
      if (shadowUserId) {
        headers["X-Shadow-As"] = shadowUserId;
      }

      const res = await fetch("/api/call/initiate", {
        method: "POST",
        headers,
        body: JSON.stringify({
          conversationId,
          receiverId: recipient.id
        })
      });

      if (res.ok) {
        const callData = await res.json();
        setCallInfo(callData);
      }
    } catch (err) {
      console.error("Failed to initiate call:", err);
    }
  };

  // If no active conversation
  if (!conversationId) {
    if (recipient) {
      return (
        <SquircleClip 
          cornerRadius={24}
          cornerSmoothing={0.6}
          className="w-72 shrink-0 h-full relative"
        >
          <div className="absolute inset-0 bg-background/65 dark:bg-background/60 backdrop-blur-md overflow-hidden">
            <ChatRightPanel 
              currentUser={currentUser}
              recipient={recipient}
              messages={[]}
              sessionToken={sessionToken}
              onViewMedia={(msgId) => setActiveGalleryMessageId(msgId)}
              shadowUserId={shadowUserId}
              initialIsBlocked={initialIsBlocked}
              initialIsBlockedByRecipient={initialIsBlockedByRecipient}
              initialIsContact={initialIsContact}
              onClose={onCloseChat}
              onStartChat={onStartChat}
            />
          </div>
          <div className="absolute inset-0 pointer-events-none z-20 border border-border/20" />
        </SquircleClip>
      );
    }

    return null;
  }

  return (
    <>
      <div className="flex-1 flex overflow-hidden h-full gap-3">
        
        {/* Central Chat View Card */}
        <SquircleClip 
          cornerRadius={24}
          cornerSmoothing={0.6}
          responsive={true}
          className="relative flex-grow max-w-[600px] w-full flex flex-col min-w-0 h-full"
        >
          <div 
            className="absolute inset-0 flex flex-col overflow-hidden bg-background/65 dark:bg-background/60 md:backdrop-blur-md"
            style={{ transform: "translate3d(0, 0, 0)" }}
          >
            <ChatConversationView
              currentUser={currentUser}
              messages={messages}
              message={messageText}
              onMessageChange={setMessageText}
              onSend={handleSendMessage}
              onSendMedia={handleSendMedia}
              onReset={onCloseChat || onLogout}
              imageUrl={imageUrl}
              onImageChange={setImageUrl}
              onVoiceSend={handleVoiceSend}
              onReaction={handleSendReaction}
              onMenuClick={onMenuClick}
              onInitiateCall={handleInitiateCall}
              recipient={recipient} // Passing custom recipient profile info for header rendering
              onDeleteMessage={handleDeleteMessage} // Unsend support
              onCancelUpload={handleCancelUpload}
              onViewMedia={(msgId) => setActiveGalleryMessageId(msgId)}
              galleryReplyMsg={galleryReplyMsg}
              onDeleteChat={handleDeleteChat}
              onClearChat={handleClearChat}
              sessionToken={sessionToken}
              conversationId={conversationId}
              onViewProfile={onViewProfile}
              onEditInitiated={setEditingMessage}
              onForwardInitiated={(m: any) => handleStartForward([m])}
              onSelectInitiated={handleStartMultiSelect}
              isMultiSelectMode={isMultiSelectMode}
              selectedMessageIds={selectedMessageIds}
              onToggleSelect={handleToggleSelect}
              editingMessage={editingMessage}
              onCancelEdit={() => setEditingMessage(null)}
              onEditSubmit={handleEditMessage}
              onBulkDelete={handleBulkDelete}
              onBulkForward={() => handleStartForward(messages.filter((m) => selectedMessageIds.has(m.id)))}
              onCancelMultiSelect={() => {
                setIsMultiSelectMode(false);
                setSelectedMessageIds(new Set());
              }}
              isLoading={isLoadingMessages}
              shadowUserId={shadowUserId}
              initialIsBlocked={initialIsBlocked}
              initialIsBlockedByRecipient={initialIsBlockedByRecipient}
              initialIsContact={initialIsContact}
            />

            {/* Inline Forwarding Dialog Modal (overlays active chat view container only) */}
            {forwardingMessages && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 animate-in fade-in duration-150">
                <div 
                  className="fixed inset-0" 
                  onClick={() => setForwardingMessages(null)} 
                />
                <div className="relative w-full max-w-[270px] rounded-[22px] bg-background/95 dark:bg-zinc-900/95 backdrop-blur-xl border border-border/10 shadow-2xl z-50 overflow-hidden flex flex-col text-center animate-in zoom-in-95 duration-150">
                  <div className="pt-5 px-4 pb-2 flex flex-col items-center">
                    <h3 className="text-[15.5px] font-bold text-foreground leading-tight">
                      Forward Message
                    </h3>
                    <p className="text-[11px] text-muted-foreground mt-1.5 leading-normal">
                      Select a contact to instantly forward {forwardingMessages.length} {forwardingMessages.length === 1 ? "message" : "messages"}.
                    </p>
                  </div>

                  {/* Search Bar */}
                  <div className="px-3 pb-3 shrink-0">
                    <div className="relative flex items-center">
                      <Search className="absolute left-2.5 size-3.5 text-muted-foreground/50" />
                      <input
                        type="text"
                        placeholder="Search..."
                        value={forwardSearchQuery}
                        onChange={(e) => setForwardSearchQuery(e.target.value)}
                        className="w-full pl-8 pr-2 h-[28px] bg-muted/40 text-[11px] rounded-lg outline-none text-foreground border border-transparent focus:border-border/30"
                      />
                    </div>
                  </div>

                  {/* Telegram Tracing Toggle */}
                  <div className="px-4 py-2 border-t border-border/10 flex items-center justify-between bg-secondary/15 shrink-0 text-left">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Include original sender credit</span>
                    <input 
                      type="checkbox" 
                      checked={showSenderInForward} 
                      onChange={(e) => setShowSenderInForward(e.target.checked)}
                      className="rounded border-border text-primary focus:ring-primary size-4 cursor-pointer"
                    />
                  </div>

                  {/* Target List */}
                  <div className="flex-1 overflow-y-auto max-h-[220px] border-t border-border/10">
                    {(() => {
                      const filteredTargets = forwardSearchQuery.trim() === "" 
                        ? forwardTargets 
                        : forwardTargets.filter(t => {
                            const name = t.participant?.name?.toLowerCase() || "";
                            const username = t.participant?.username?.toLowerCase() || "";
                            return name.includes(forwardSearchQuery.toLowerCase()) || username.includes(forwardSearchQuery.toLowerCase());
                          });

                      if (forwardTargets.length === 0) {
                        return (
                          <div className="text-center py-6 text-xs text-muted-foreground flex flex-col items-center justify-center gap-2">
                            <Loader2 className="size-4 animate-spin text-primary" />
                            <span>Loading chats...</span>
                          </div>
                        );
                      }

                      if (filteredTargets.length === 0) {
                        return (
                          <div className="text-center py-6 text-xs text-muted-foreground italic">
                            No results matching "{forwardSearchQuery}"
                          </div>
                        );
                      }

                      const activeChats = filteredTargets.filter(t => !t.isNew);
                      const contactsOnly = filteredTargets.filter(t => t.isNew);

                      return (
                        <div className="flex flex-col">
                          {/* Active Chats */}
                          {activeChats.map((target) => {
                            const targetUser = target.participant;
                            if (!targetUser) return null;
                            return (
                              <button
                                key={target.id}
                                onClick={() => handleInstantForward(target.id)}
                                className="w-full h-11 text-foreground hover:bg-muted/50 active:bg-muted/70 transition-colors text-[13px] flex items-center gap-2.5 px-4 text-left border-b border-border/10 focus:outline-none cursor-pointer"
                              >
                                <Avatar className="size-6 border border-border/40 shrink-0">
                                  {targetUser.pfpUrl ? (
                                    <AvatarImage src={targetUser.pfpUrl} alt={targetUser.name} />
                                  ) : null}
                                  <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-bold">
                                    {targetUser.name?.slice(0, 2).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="truncate font-semibold text-xs text-foreground leading-none">{targetUser.name}</span>
                              </button>
                            );
                          })}

                          {/* Contacts */}
                          {contactsOnly.map((target) => {
                            const targetUser = target.participant;
                            if (!targetUser) return null;
                            return (
                              <button
                                key={target.id}
                                onClick={() => handleInstantForward(target.id)}
                                className="w-full h-11 text-foreground hover:bg-muted/50 active:bg-muted/70 transition-colors text-[13px] flex items-center gap-2.5 px-4 text-left border-b border-border/10 focus:outline-none cursor-pointer"
                              >
                                <Avatar className="size-6 border border-border/40 shrink-0">
                                  {targetUser.pfpUrl ? (
                                    <AvatarImage src={targetUser.pfpUrl} alt={targetUser.name} />
                                  ) : null}
                                  <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-bold">
                                    {targetUser.name?.slice(0, 2).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="truncate font-semibold text-xs text-foreground leading-none">{targetUser.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Cancel Button */}
                  <button
                    type="button"
                    onClick={() => setForwardingMessages(null)}
                    className="w-full h-11 text-primary font-bold hover:bg-muted/50 active:bg-muted/70 transition-colors text-[13.5px] flex items-center justify-center cursor-pointer focus:outline-none"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="absolute inset-0 pointer-events-none z-20 border-0 md:border md:border-border/20" />
        </SquircleClip>

        {/* 3rd Column Desktop Right Panel Card */}
        <SquircleClip 
          cornerRadius={24}
          cornerSmoothing={0.6}
          className="hidden lg:block w-72 shrink-0 h-full relative"
        >
          <div className="absolute inset-0 bg-background/65 dark:bg-background/60 backdrop-blur-md overflow-hidden">
            <ChatRightPanel 
              currentUser={currentUser}
              recipient={recipient}
              messages={messages}
              sessionToken={sessionToken}
              onDeleteMessage={handleDeleteMessage}
              onViewMedia={(msgId) => setActiveGalleryMessageId(msgId)}
              shadowUserId={shadowUserId}
              initialIsBlocked={initialIsBlocked}
              initialIsBlockedByRecipient={initialIsBlockedByRecipient}
              initialIsContact={initialIsContact}
            />
          </div>
          <div className="absolute inset-0 pointer-events-none z-20 border border-border/20" />
        </SquircleClip>
      </div>


      <CallModal
        sessionToken={sessionToken}
        currentUserId={shadowUserId || currentUser.id}
        currentUsername={currentUser.username}
        callInfo={callInfo}
        onClose={() => setCallInfo(null)}
        shadowUserId={shadowUserId}
      />

      {activeGalleryMessageId && (
        <MediaViewerGallery
          messages={messages}
          activeMessageId={activeGalleryMessageId}
          onClose={() => {
            setActiveGalleryMessageId(null);
            setGalleryReplyMsg(null);
          }}
          currentUser={currentUser}
          partnerName={recipient?.name || "Partner"}
          onReply={(m: any) => setGalleryReplyMsg(m)}
          onForwardInitiated={(m: any) => handleStartForward([m])}
          onDeleteMessage={handleDeleteMessage}
          sessionToken={sessionToken}
        />
      )}
    </>
  );
}

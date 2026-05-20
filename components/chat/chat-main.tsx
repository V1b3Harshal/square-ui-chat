"use client";

import { useState, useEffect, useRef } from "react";
import { ChatConversationView } from "./chat-conversation-view";
import { CallModal } from "./call-modal";

interface ReplyTo {
  id: string;
  content: string;
  sender: "user" | "ai";
}

interface Message {
  id: string;
  content: string;
  sender: "user" | "ai";
  timestamp: Date;
  imageUrl?: string;
  audioUrl?: string;
  replyTo?: ReplyTo;
  reaction?: string | null;
  aiReaction?: string | null;
  isSticker?: boolean;
  stickerEmoji?: string;
}

interface GhostMessage {
  id: string;
  content: string;
  sender: "user" | "admin";
  timestamp: number;
  imageUrl?: string;
  replyTo?: ReplyTo;
}

interface ChatMainProps {
  isGhostMode?: boolean;
  sessionId?: string | null;
  userName?: string;
  onEndSession?: () => void;
  onActivateGhost?: (id: string) => void;
  isConversationStarted?: boolean;
  onConversationStartedChange?: (started: boolean) => void;
  onMenuClick?: () => void;
}

export function ChatMain({ 
  isGhostMode, 
  sessionId, 
  userName = "User", 
  onEndSession, 
  onActivateGhost,
  isConversationStarted: isConversationStartedProp,
  onConversationStartedChange,
  onMenuClick
}: ChatMainProps = {}) {
  const [message, setMessage] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [selectedMode, setSelectedMode] = useState("fast");
  const [selectedModel, setSelectedModel] = useState("hprime-3");
  
  const [localStarted, setLocalStarted] = useState(false);
  const isConversationStarted = isConversationStartedProp ?? localStarted;
  
  const setStarted = (val: boolean) => {
    setLocalStarted(val);
    if (onConversationStartedChange) onConversationStartedChange(val);
  };

  const [messages, setMessages] = useState<Message[]>([]);
  const [timerEndsAt, setTimerEndsAt] = useState<number | null>(null);
  const [adminLastSeen, setAdminLastSeen] = useState<number | null>(null);
  const [killedReason, setKilledReason] = useState<string | null>(null);
  const [statusInfo, setStatusInfo] = useState<{ text: string; endsAt: number } | null>(null);
  const [statusMsgCount, setStatusMsgCount] = useState<number>(0);
  const [callInfo, setCallInfo] = useState<{
    roomName: string;
    type: "audio" | "video";
    status: "ringing" | "active" | "ended";
    initiatedBy: "user" | "admin";
  } | null>(null);

  // Ghost mode states
  const onEndSessionRef = useRef(onEndSession);
  onEndSessionRef.current = onEndSession;
  const activatingRef = useRef(false); // prevents double-activate

  // Global browser audio context unlocker for user-gesture authorization
  useEffect(() => {
    const unlockAudio = () => {
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContextClass) {
          const audioCtx = new AudioContextClass();
          if (audioCtx.state === "suspended") {
            audioCtx.resume().catch(() => {});
          }
          const buffer = audioCtx.createBuffer(1, 1, 22050);
          const source = audioCtx.createBufferSource();
          source.buffer = buffer;
          source.connect(audioCtx.destination);
          source.start(0);
        }
      } catch {}
      document.removeEventListener("click", unlockAudio);
      document.removeEventListener("touchstart", unlockAudio);
    };
    document.addEventListener("click", unlockAudio);
    document.addEventListener("touchstart", unlockAudio);
    return () => {
      document.removeEventListener("click", unlockAudio);
      document.removeEventListener("touchstart", unlockAudio);
    };
  }, []);

  // Poll for admin replies when Ghost mode is active
  useEffect(() => {
    if (!isGhostMode || !sessionId) return;

    const pollInterval = setInterval(async () => {
      try {
        const res = await fetch(`/api/ghost-poll?sessionId=${sessionId}`);
        if (!res.ok) return;
        
        const data = await res.json();
        
        if (data.killed) {
          clearInterval(pollInterval);
          setKilledReason(data.reason || "ended");
          setTimeout(() => {
            if (onEndSessionRef.current) onEndSessionRef.current();
          }, 2500);
          return;
        }

        if (data.adminLastSeen !== undefined) setAdminLastSeen(data.adminLastSeen);
        if (data.timerInfo?.endsAt) setTimerEndsAt(data.timerInfo.endsAt);
        if (data.timerInfo?.endsAt === null) setTimerEndsAt(null);
        if (data.statusInfo !== undefined) setStatusInfo(data.statusInfo);
        if (data.statusMsgCount !== undefined) setStatusMsgCount(data.statusMsgCount);
        if (data.callInfo !== undefined) setCallInfo(data.callInfo);

        if (data.messages && data.messages.length > 0) {
          const events = data.messages.map((m: any) => typeof m === "string" ? JSON.parse(m) : m);
          setMessages((prev) => {
            let next = [...prev];
            const ids = new Set(next.map(m => m.id));
            for (const ev of events) {
              if (ev.type === "reaction") {
                next = next.map(msg => {
                  if (msg.id === ev.targetId) {
                    if (ev.isBot) {
                      return { ...msg, reaction: ev.emoji };
                    } else {
                      return { ...msg, aiReaction: ev.emoji };
                    }
                  }
                  return msg;
                });
              } else if (ev.type === "delete") {
                next = next.filter(msg => msg.id !== ev.targetId);
              } else if (ev.type === "clear_all") {
                next = [];
              } else if (ev.type === "clear_till") {
                const targetIdx = next.findIndex(msg => msg.id === ev.targetId);
                if (targetIdx !== -1) {
                  next = next.slice(targetIdx + 1);
                }
              } else if (ev.type === "timer") {
                setTimerEndsAt(ev.endsAt);
              } else if (ev.type === "sound" && ev.url) {
                console.log("[sound] Triggering meme sound:", ev.name, ev.url);

                const absoluteUrl = window.location.origin + ev.url;
                const audioEl = document.getElementById("ghost-meme-player") as HTMLAudioElement;
                if (audioEl) {
                  audioEl.src = encodeURI(absoluteUrl);
                  audioEl.volume = 1.0;
                  audioEl.play().catch(e => {
                    console.warn("[sound] Play blocked by browser, scheduling on first user touch...", e);
                    const triggerPlay = () => {
                      audioEl.play().catch(() => {});
                      document.removeEventListener("click", triggerPlay);
                      document.removeEventListener("touchstart", triggerPlay);
                    };
                    document.addEventListener("click", triggerPlay);
                    document.addEventListener("touchstart", triggerPlay);
                  });
                }
              } else if (ev.sender === "admin" && !ids.has(ev.id)) {
                ids.add(ev.id);
                next.push({
                  id: ev.id,
                  content: ev.content || "",
                  imageUrl: ev.imageUrl,
                  audioUrl: ev.audioUrl,
                  isSticker: ev.isSticker,
                  stickerEmoji: ev.stickerEmoji,
                  sender: "ai" as const,
                  timestamp: new Date(ev.timestamp),
                  replyTo: ev.replyTo ? {
                    id: ev.replyTo.id,
                    content: ev.replyTo.content,
                    sender: ev.replyTo.sender === "user" ? ("user" as const) : ("ai" as const),
                  } : undefined,
                });
              }
            }
            return next;
          });
        }
      } catch { /* silent */ }
    }, 1000);

    return () => clearInterval(pollInterval);
  }, [isGhostMode, sessionId]);

  const sendGhostMessage = async (content: string, imageToUpload?: string | null, replyTo?: ReplyTo, messageId?: string) => {
    try {
      await fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          userName,
          type: "message",
          content,
          imageUrl: imageToUpload,
          replyTo,
          messageId,
        }),
      });
    } catch {
      // Silence
    }
  };

  const handleVoiceSend = async (audioBase64: string, mimeType: string, replyTo?: ReplyTo) => {
    if (!isGhostMode || !sessionId) return;
    const localId = Date.now().toString();
    // Add to local messages immediately
    setMessages(prev => [...prev, {
      id: localId,
      content: "",
      audioUrl: `data:${mimeType};base64,${audioBase64}`,
      sender: "user",
      timestamp: new Date(),
      replyTo,
    }]);
    // Send to server
    try {
      await fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId, userName,
          type: "voice",
          audioBase64, mimeType,
          replyTo,
          messageId: localId,
        }),
      });
    } catch { /* silent */ }
  };

  const handleExpire = (messageId: string) => {
    setMessages(prev => prev.filter(m => m.id !== messageId));
  };

  const handleReaction = async (targetId: string, emoji: string | null) => {
    setMessages(prev => prev.map(msg => msg.id === targetId ? { ...msg, reaction: emoji } : msg));
    if (isGhostMode) {
      try {
        await fetch("/api/notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId,
            type: "reaction",
            targetId,
            emoji
          })
        });
      } catch {}
    }
  };

  const handleInitiateCall = async (type: "audio" | "video") => {
    if (!sessionId) return;
    
    // Request browser camera/mic permissions BEFORE signaling/ringing
    try {
      const constraints = type === "video" 
        ? { audio: true, video: true } 
        : { audio: true };
      
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      // Immediately stop the temporary stream tracks to avoid keeping the camera/mic light on until answered
      stream.getTracks().forEach(track => track.stop());
    } catch (permissionErr) {
      console.warn("Call initiation permission denied by user:", permissionErr);
      alert("Permission Denied: GhostChat needs microphone and camera permissions to initiate call connections. Please grant permissions in your browser and try again.");
      return;
    }

    try {
      const res = await fetch("/api/call/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "initiate",
          sessionId,
          type
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.callInfo) {
          setCallInfo(data.callInfo);
        }
      }
    } catch (err) {
      console.error("Failed to initiate call:", err);
    }
  };

  const handleSendSticker = async (fileId: string, rawUrl: string, replyTo?: ReplyTo) => {
    if (!isGhostMode || !sessionId) return;
    const localId = Date.now().toString();
    
    setMessages(prev => [...prev, {
      id: localId,
      content: "",
      imageUrl: rawUrl,
      isSticker: true,
      sender: "user",
      timestamp: new Date(),
      replyTo,
    }]);

    try {
      await fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          userName,
          type: "sticker",
          fileId,
          replyTo,
          messageId: localId,
        }),
      });
    } catch { /* silence */ }
  };

  const streamAIResponse = async (userMessage: string, currentMessages: Message[]) => {
    const newMessages = [
      ...currentMessages,
      {
        id: Date.now().toString(),
        content: userMessage,
        sender: "user" as const,
        timestamp: new Date(),
      },
    ];
    setMessages(newMessages);

    const aiMessageId = (Date.now() + 1).toString();
    setMessages((prev) => [
      ...prev,
      {
        id: aiMessageId,
        content: "",
        sender: "ai" as const,
        timestamp: new Date(),
      },
    ]);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(errText);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let done = false;
      let text = "";

      while (reader && !done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        if (!value) continue;
        
        const chunkValue = decoder.decode(value, { stream: true });
        
        const lines = chunkValue.split('\n');
        for (const line of lines) {
          if (line.startsWith('data: ') && line !== 'data: [DONE]') {
            try {
              const data = JSON.parse(line.slice(6));
              const token = data.choices[0]?.delta?.content || "";
              text += token;
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === aiMessageId ? { ...msg, content: text } : msg
                )
              );
            } catch (e) {
              // Ignore parse errors on incomplete chunks
            }
          }
        }
      }
    } catch (error: any) {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === aiMessageId ? { ...msg, content: error.message || "Error connecting to AI." } : msg
        )
      );
    }
  };

  const handleSend = async () => {
    if (!message.trim() && !imageUrl) return;

    // Already in ghost mode — just send normally, never re-activate
    if (isGhostMode) {
      sendGhostMessage(message, imageUrl);
      setMessage("");
      setImageUrl(null);
      return;
    }

    if (selectedMode === "think" && onActivateGhost) {
      // Prevent double-fire (React StrictMode, rapid taps, etc.)
      if (activatingRef.current) return;
      activatingRef.current = true;
      try {
        const response = await fetch("/api/activate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userName }),
        });
        if (response.ok) {
          const data = await response.json();
          onActivateGhost(data.sessionId);
          setStarted(true);
          // Send first message
          await fetch("/api/notify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              sessionId: data.sessionId,
              userName,
              type: "message",
              content: message,
              imageUrl,
            }),
          });
          setMessages([{
            id: Date.now().toString(),
            content: message,
            imageUrl: imageUrl || undefined,
            sender: "user",
            timestamp: new Date(),
          }]);
          setMessage("");
          setImageUrl(null);
          return;
        }
      } catch (err) {
        console.error("Activate failed", err);
      } finally {
        activatingRef.current = false;
      }
    }

    // Non-ghost AI mode
    setStarted(true);
    streamAIResponse(message, []);
    setMessage("");
    setImageUrl(null);
  };

  const handleReset = async () => {
    // If in ghost mode, properly end the session before resetting
    if (isGhostMode && sessionId) {
      try {
        await fetch("/api/notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId,
            type: "disconnect",
          }),
        });
      } catch {
        // Silence errors
      }
      // Trigger full session teardown → reloads page → shows onboarding modal
      if (onEndSession) {
        onEndSession();
        return; // page will reload, no need to reset local state
      }
    }

    setStarted(false);
    setMessages([]);
    setMessage("");
    setImageUrl(null);
  };

  const handleSendMessage = (content: string, replyTo?: ReplyTo) => {
    if (!content.trim() && !imageUrl) return;
    
    const msgId = Date.now().toString();
    
    sendGhostMessage(content, imageUrl, replyTo, msgId);
    setMessages((prev) => [
      ...prev,
      {
        id: msgId,
        content,
        imageUrl: imageUrl || undefined,
        sender: "user",
        timestamp: new Date(),
        replyTo,
      }
    ]);
    
    setMessage("");
    setImageUrl(null);
  };

  return (
    <>
      <audio id="ghost-meme-player" style={{ display: "none" }} preload="auto" />
      <ChatConversationView
        messages={messages}
        message={message}
        onMessageChange={setMessage}
        onSend={handleSendMessage}
        onSendSticker={handleSendSticker}
        onReset={handleReset}
        imageUrl={imageUrl}
        onImageChange={setImageUrl}
        onReaction={handleReaction}
        timerEndsAt={timerEndsAt}
        adminLastSeen={adminLastSeen}
        killedReason={killedReason}
        onVoiceSend={handleVoiceSend}
        onExpire={handleExpire}
        onMenuClick={onMenuClick}
        statusInfo={statusInfo}
        statusMsgCount={statusMsgCount}
        onInitiateCall={handleInitiateCall}
      />
      <CallModal
        sessionId={sessionId || ""}
        callInfo={callInfo}
        onClose={() => setCallInfo(null)}
      />
    </>
  );
}

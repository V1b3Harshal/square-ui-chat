"use client";

import { useState, useEffect, useRef } from "react";
import { ChatWelcomeScreen } from "./chat-welcome-screen";
import { ChatConversationView } from "./chat-conversation-view";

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
  replyTo?: ReplyTo;
  reaction?: string | null;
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
}

export function ChatMain({ isGhostMode, sessionId, userName = "User", onEndSession, onActivateGhost }: ChatMainProps = {}) {
  const [message, setMessage] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [selectedMode, setSelectedMode] = useState("fast");
  const [selectedModel, setSelectedModel] = useState("hprime-3");
  const [isConversationStarted, setIsConversationStarted] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [queueStatus, setQueueStatus] = useState<{ position: number; total: number } | null>(null);
  const [timerEndsAt, setTimerEndsAt] = useState<number | null>(null);
  const [adminLastSeen, setAdminLastSeen] = useState<number | null>(null);
  const [isKilled, setIsKilled] = useState(false);

  // Ghost mode states
  const onEndSessionRef = useRef(onEndSession);
  onEndSessionRef.current = onEndSession;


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
          setIsKilled(true);
          // Brief feedback delay then tear down
          setTimeout(() => {
            if (onEndSessionRef.current) onEndSessionRef.current();
          }, 2000);
          return;
        }
        
        // Update queue status
        if (data.queueStatus !== undefined) {
          setQueueStatus(data.queueStatus); // null when active, { position, total } when waiting
        }
        
        // Update admin online status
        if (data.adminLastSeen !== undefined) setAdminLastSeen(data.adminLastSeen);

        // Update timer
        if (data.timerInfo?.endsAt) setTimerEndsAt(data.timerInfo.endsAt);

        // Process events
        if (data.messages && data.messages.length > 0) {
          const events = data.messages.map((m: any) => typeof m === "string" ? JSON.parse(m) : m);
          
          setMessages((prev) => {
            let nextMessages = [...prev];
            const existingIds = new Set(nextMessages.map(m => m.id));
            
            for (const ev of events) {
              if (ev.type === "reaction") {
                nextMessages = nextMessages.map(msg =>
                  msg.id === ev.targetId ? { ...msg, reaction: ev.emoji } : msg
                );
              } else if (ev.type === "delete") {
                nextMessages = nextMessages.filter(msg => msg.id !== ev.targetId);
              } else if (ev.type === "timer") {
                setTimerEndsAt(ev.endsAt);
              } else if (ev.type === "promoted") {
                // Promoted — now active. Clear queue status.
                setQueueStatus(null);
              } else if (ev.sender === "admin") {
                // Deduplicate by ID to prevent double-delivery
                if (!existingIds.has(ev.id)) {
                  existingIds.add(ev.id);
                  nextMessages.push({
                    id: ev.id,
                    content: ev.content || "",
                    imageUrl: ev.imageUrl,
                    sender: "ai" as const,
                    timestamp: new Date(ev.timestamp),
                    replyTo: ev.replyTo ? {
                      id: ev.replyTo.id,
                      content: ev.replyTo.content,
                      sender: ev.replyTo.sender === "user" ? ("user" as const) : ("ai" as const)
                    } : undefined,
                  });
                }
              }
            }
            return nextMessages;
          });
        }
      } catch (err) {
        // Silence polling errors
      }
    }, 800);

    return () => clearInterval(pollInterval);
  }, [isGhostMode, sessionId]);

  useEffect(() => {
    // Leftover effect removed
  }, [isGhostMode]);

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
    } catch (error) {
      // Silence errors
    }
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
    
    if (selectedMode === "think" && !isGhostMode && onActivateGhost) {
      try {
        const response = await fetch("/api/activate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: "think", userName }),
        });
        if (response.ok) {
          const data = await response.json();

          // Activate Ghost Mode (starts polling) regardless of active/queued
          onActivateGhost(data.sessionId);

          // Switch to conversation view immediately
          setIsConversationStarted(true);

          if (data.status === "queued") {
            // Show waiting state — user's message is buffered server-side via notify
            setQueueStatus({ position: data.position, total: data.position });
            // Still buffer the first message so it arrives when admin picks them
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
            // Show message in UI even while waiting
            setMessages([{
              id: Date.now().toString(),
              content: message,
              imageUrl: imageUrl || undefined,
              sender: "user",
              timestamp: new Date(),
            }]);
          } else {
            // Active — send first message normally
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
          }

          setMessage("");
          setImageUrl(null);
          return;
        }
      } catch (err) {
        console.error("Failed to activate think mode", err);
      }
    }
    
    if (isGhostMode) {
      sendGhostMessage(message, imageUrl);
    } else {
      setIsConversationStarted(true);
      streamAIResponse(message, []);
    }
    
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

    setIsConversationStarted(false);
    setMessages([]);
    setMessage("");
    setImageUrl(null);
  };

  const handleSendMessage = (content: string, replyTo?: ReplyTo) => {
    if (!content.trim() && !imageUrl) return;
    
    const msgId = Date.now().toString();
    
    if (isGhostMode) {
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
    } else {
      streamAIResponse(content, messages);
    }
    
    setMessage("");
    setImageUrl(null);
  };

  return (
    <>
      {isConversationStarted ? (
        <ChatConversationView
          messages={messages}
          message={message}
          onMessageChange={setMessage}
          onSend={handleSendMessage}
          onReset={handleReset}
          imageUrl={imageUrl}
          onImageChange={setImageUrl}
          onReaction={handleReaction}
          queueStatus={queueStatus}
          timerEndsAt={timerEndsAt}
          adminLastSeen={adminLastSeen}
          isKilled={isKilled}
        />
      ) : (
        <ChatWelcomeScreen
          message={message}
          onMessageChange={setMessage}
          onSend={handleSend}
          selectedMode={selectedMode}
          onModeChange={setSelectedMode}
          selectedModel={selectedModel}
          onModelChange={setSelectedModel}
          imageUrl={imageUrl}
          onImageChange={setImageUrl}
        />
      )}
    </>
  );
}

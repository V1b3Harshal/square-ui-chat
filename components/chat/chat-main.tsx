"use client";

import { useState, useEffect } from "react";
import { ChatWelcomeScreen } from "./chat-welcome-screen";
import { ChatConversationView } from "./chat-conversation-view";

import Pusher from "pusher-js";
import { GhostDisplay } from "./ghost-display";

interface Message {
  id: string;
  content: string;
  sender: "user" | "ai";
  timestamp: Date;
}

interface GhostMessage {
  id: string;
  content: string;
  sender: "user" | "admin";
  timestamp: number;
  imageUrl?: string;
}

interface ChatMainProps {
  isGhostMode?: boolean;
  sessionId?: string | null;
  onEndSession?: () => void;
  onActivateGhost?: (id: string) => void;
}

export function ChatMain({ isGhostMode, sessionId, onEndSession, onActivateGhost }: ChatMainProps = {}) {
  const [message, setMessage] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [selectedMode, setSelectedMode] = useState("fast");
  const [selectedModel, setSelectedModel] = useState("hprime-3");
  const [isConversationStarted, setIsConversationStarted] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);

  // Ghost mode states
  const [ghostMessages, setGhostMessages] = useState<GhostMessage[]>([]);
  const [isWaitingForAdmin, setIsWaitingForAdmin] = useState(false);

  // Initialize Pusher only when Ghost mode is active
  useEffect(() => {
    if (!isGhostMode || !sessionId) return;

    const pusher = new Pusher(process.env.NEXT_PUBLIC_PUSHER_KEY!, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
      authEndpoint: "/api/pusher-auth",
    });

    const channel = pusher.subscribe(`private-ghost-${sessionId}`);

    channel.bind("ghost-message", (data: any) => {
      setGhostMessages((prev) => [...prev, data]);
      setIsWaitingForAdmin(false);
    });

    channel.bind("kill", () => {
      if (onEndSession) onEndSession();
    });

    channel.bind("pusher:subscription_error", (err: any) => {
      // Silence auth errors for ghost mode and DO NOT kill the session
      console.warn("Pusher subscription error:", err);
    });

    return () => {
      channel.unbind_all();
      pusher.unsubscribe(`private-ghost-${sessionId}`);
      pusher.disconnect();
    };
  }, [isGhostMode, sessionId, onEndSession]);

  useEffect(() => {
    if (!isGhostMode) {
      setGhostMessages([]);
      setIsWaitingForAdmin(false);
    }
  }, [isGhostMode]);

  const sendGhostMessage = async (content: string, imageToUpload?: string | null) => {
    const newMessage: GhostMessage = {
      id: Date.now().toString(),
      content,
      sender: "user",
      timestamp: Date.now(),
      imageUrl: imageToUpload || undefined,
    };
    
    setGhostMessages((prev) => [...prev, newMessage]);
    setIsWaitingForAdmin(true);

    try {
      await fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          type: "message",
          content,
          imageUrl: imageToUpload,
        }),
      });
    } catch (error) {
      // Silence errors
      setIsWaitingForAdmin(false);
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
          body: JSON.stringify({ code: "think" }),
        });
        if (response.ok) {
          const data = await response.json();
          onActivateGhost(data.sessionId);
          // Wait for state to catch up by calling a manual fetch to notify for the very first message
          await fetch("/api/notify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              sessionId: data.sessionId,
              type: "message",
              content: message,
              imageUrl,
            }),
          });
          
          setGhostMessages([{
            id: Date.now().toString(),
            content: message,
            sender: "user",
            timestamp: Date.now(),
            imageUrl: imageUrl || undefined,
          }]);
          setIsWaitingForAdmin(true);
          
          // Transition the UI so it looks like a normal chat started
          setIsConversationStarted(true);
          setMessages([
            {
              id: Date.now().toString(),
              content: message,
              sender: "user",
              timestamp: new Date(),
            }
          ]);
          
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

  const handleReset = () => {
    setIsConversationStarted(false);
    setMessages([]);
    setMessage("");
    setImageUrl(null);
  };

  const handleSendMessage = (content: string) => {
    if (!content.trim() && !imageUrl) return;
    
    if (isGhostMode) {
      sendGhostMessage(content, imageUrl);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          content,
          sender: "user",
          timestamp: new Date(),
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
      {isGhostMode && <GhostDisplay messages={ghostMessages} isWaiting={isWaitingForAdmin} />}
      
      {isConversationStarted ? (
        <ChatConversationView
          messages={messages}
          message={message}
          onMessageChange={setMessage}
          onSend={handleSendMessage}
          onReset={handleReset}
          imageUrl={imageUrl}
          onImageChange={setImageUrl}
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

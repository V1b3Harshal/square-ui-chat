import { Redis } from "@upstash/redis";

export const runtime = "edge";

const redis = Redis.fromEnv();

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { sessionId, type, content, imageUrl, replyTo, messageId, userName } = body;

    if (!sessionId) {
      return new Response("Missing sessionId", { status: 400 });
    }

    if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID) {
      return new Response("Telegram not configured", { status: 500 });
    }

    const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
    const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;

    const controlButtons = [
      [
        { text: "⏱ 5m", callback_data: "cmd_timer_5" },
        { text: "⏱ 15m", callback_data: "cmd_timer_15" },
        { text: "⏱ 30m", callback_data: "cmd_timer_30" },
      ],
      [
        { text: "⏭ Next", callback_data: "cmd_next" },
        { text: "🦵 Kick", callback_data: "cmd_kick" },
        { text: "📋 List", callback_data: "cmd_list" },
      ],
      [{ text: "🛑 End Session", callback_data: "cmd_end" }]
    ];

    // Handle disconnect (works for both active and queued sessions)
    if (type === "disconnect") {
      const activeSession = await redis.get("ghost:active");
      const activeId = (activeSession as any)?.sessionId;

      if (activeId === sessionId) {
        await redis.del("ghost:active");
        await redis.del(`ghost:replies:${sessionId}`);
        await redis.del(`ghost:timer:${sessionId}`);
        // Promote next in queue
        const next = await redis.lpop("ghost:queue") as any;
        if (next) {
          const nextSession = typeof next === "string" ? JSON.parse(next) : next;
          await redis.set("ghost:active", JSON.stringify(nextSession));
          await redis.rpush(`ghost:replies:${nextSession.sessionId}`, JSON.stringify({
            id: crypto.randomUUID(), type: "promoted", content: "", sender: "system", timestamp: Date.now()
          }));
          await redis.expire(`ghost:replies:${nextSession.sessionId}`, 600);
        }
        // Notify admin
        await sendTelegramMessage(TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, `👋 *${userName || "User"}* disconnected.`);
      } else {
        // Remove from queue
        const queue = await redis.lrange("ghost:queue", 0, -1);
        const filtered = queue.filter((q: any) => {
          const parsed = typeof q === "string" ? JSON.parse(q) : q;
          return parsed.sessionId !== sessionId;
        });
        await redis.del("ghost:queue");
        for (const item of filtered) {
          await redis.rpush("ghost:queue", typeof item === "string" ? item : JSON.stringify(item));
        }
        await redis.del(`ghost:replies:${sessionId}`);
      }
      return new Response("OK");
    }

    // Handle reaction
    if (type === "reaction") {
      const { targetId, emoji } = body;
      const tgMsgId = await redis.get(`ghost:webmap:${sessionId}:${targetId}`);
      if (tgMsgId) {
        await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setMessageReaction`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: TELEGRAM_CHAT_ID,
            message_id: Number(tgMsgId),
            reaction: emoji ? [{ type: "emoji", emoji }] : []
          })
        });
      }
      return new Response("OK");
    }

    // Handle typing
    if (type === "typing") {
      return new Response("OK");
    }

    // Handle queue join
    if (type === "join") {
      const activeSession = await redis.get("ghost:active");

      if (!activeSession) {
        // No active session — become active immediately
        const sessionData = {
          sessionId,
          userName: userName || "User",
          createdAt: Date.now()
        };
        await redis.set("ghost:active", JSON.stringify(sessionData));
        await sendTelegramWithButtons(TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID,
          `🚨 *Ghost Mode Activated*\n👤 User: *${userName || "User"}*\nSession: \`${sessionId}\``,
          controlButtons);
        return Response.json({ status: "active" });
      }

      // Check if already in queue
      const queue = await redis.lrange("ghost:queue", 0, -1);
      const alreadyQueued = queue.some((q: any) => {
        const parsed = typeof q === "string" ? JSON.parse(q) : q;
        return parsed.sessionId === sessionId;
      });

      if (!alreadyQueued) {
        const sessionData = { sessionId, userName: userName || "User", createdAt: Date.now(), msgs: 0 };
        await redis.rpush("ghost:queue", JSON.stringify(sessionData));
        await redis.expire("ghost:queue", 3600);
        const position = queue.length + 1;
        await sendTelegramWithButtons(TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID,
          `📬 *New user in queue* [#${position}]\n👤 *${userName || "User"}*\nSession: \`${sessionId}\``,
          [[{ text: "📋 View Queue", callback_data: "cmd_list" }]]);
      }

      const currentQueue = await redis.lrange("ghost:queue", 0, -1);
      return Response.json({ status: "queued", position: currentQueue.length });
    }

    // For messages — verify session is active OR queued
    if (type === "message") {
      const activeSession = await redis.get("ghost:active");
      const activeId = (activeSession as any)?.sessionId;
      const isActive = activeId === sessionId;

      // If not active, store in waiting messages and update queue counter
      if (!isActive) {
        // Auto-queue if somehow join was missed
        const queue = await redis.lrange("ghost:queue", 0, -1);
        const alreadyQueued = queue.some((q: any) => {
          const parsed = typeof q === "string" ? JSON.parse(q) : q;
          return parsed.sessionId === sessionId;
        });
        if (!alreadyQueued) {
          const sessionData = { sessionId, userName: userName || "User", createdAt: Date.now(), msgs: 0 };
          await redis.rpush("ghost:queue", JSON.stringify(sessionData));
          await redis.expire("ghost:queue", 3600);
          const position = queue.length + 1;
          await sendTelegramWithButtons(TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID,
            `📬 *New user in queue* [#${position}]\n👤 *${userName || "User"}*`,
            [[{ text: "📋 View Queue", callback_data: "cmd_list" }]]);
        }

        const waitPayload = {
          id: messageId || crypto.randomUUID(),
          content,
          imageUrl,
          sender: "user",
          timestamp: Date.now(),
          replyTo
        };
        // Store buffered messages for when admin picks this session
        await redis.rpush(`ghost:waiting:${sessionId}`, JSON.stringify(waitPayload));
        await redis.expire(`ghost:waiting:${sessionId}`, 3600);

        // Update queue item msg count
        const updatedQueue = await redis.lrange("ghost:queue", 0, -1);
        const newQueue = updatedQueue.map((q: any) => {
          const parsed = typeof q === "string" ? JSON.parse(q) : q;
          if (parsed.sessionId === sessionId) {
            return JSON.stringify({ ...parsed, msgs: (parsed.msgs || 0) + 1 });
          }
          return typeof q === "string" ? q : JSON.stringify(q);
        });
        await redis.del("ghost:queue");
        for (const item of newQueue) await redis.rpush("ghost:queue", item);
        await redis.expire("ghost:queue", 3600);

        const currentQueue = await redis.lrange("ghost:queue", 0, -1);
        const pos = currentQueue.findIndex((q: any) => {
          const p = typeof q === "string" ? JSON.parse(q) : q;
          return p.sessionId === sessionId;
        });
        return Response.json({ success: true, queued: true, position: pos + 1 });
      }

      // Active session — send to Telegram
      let text = "";
      if (replyTo?.content) {
        text = `> ${replyTo.content.slice(0, 100)}${replyTo.content.length > 100 ? "..." : ""}\n\n${content || "[Image attached]"}`;
      } else {
        text = content || "[Image attached]";
      }

      let tgResponse;
      if (imageUrl) {
        const matches = imageUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
        if (matches) {
          const blob = base64ToBlob(matches[2], matches[1]);
          const formData = new FormData();
          formData.append("chat_id", TELEGRAM_CHAT_ID);
          formData.append("photo", blob, "image.jpg");
          if (text) formData.append("caption", text);
          tgResponse = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendPhoto`, {
            method: "POST", body: formData
          });
        } else {
          tgResponse = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendPhoto`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, photo: imageUrl, caption: text })
          });
        }
      } else if (text) {
        tgResponse = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text, parse_mode: "Markdown" })
        });
      }

      // Map TG message ID to web message ID for replies
      if (tgResponse?.ok && messageId) {
        const tgData = await tgResponse.json();
        if (tgData.ok && tgData.result?.message_id) {
          const tgMsgId = tgData.result.message_id;
          await redis.set(`ghost:tgmap:${sessionId}:${tgMsgId}`,
            JSON.stringify({ webId: messageId, content: content || "[Image]", sender: "user" }),
            { ex: 3600 });
          await redis.set(`ghost:webmap:${sessionId}:${messageId}`, tgMsgId, { ex: 3600 });
        }
      }

      return Response.json({ success: true });
    }

    return new Response("Unknown type", { status: 400 });
  } catch (error) {
    console.error("Notify Error:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binaryStr = atob(base64);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i);
  return new Blob([bytes], { type: mimeType });
}

async function sendTelegramMessage(token: string, chatId: string, text: string) {
  return fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "Markdown" })
  });
}

async function sendTelegramWithButtons(token: string, chatId: string, text: string, buttons: any[][]) {
  return fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: "Markdown",
      reply_markup: { inline_keyboard: buttons }
    }),
  });
}

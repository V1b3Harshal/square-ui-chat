import { Redis } from "@upstash/redis";

export const runtime = "edge";

const redis = Redis.fromEnv();
const TELEGRAM_WEBHOOK_SECRET = process.env.TELEGRAM_WEBHOOK_SECRET;

export async function POST(req: Request) {
  try {
    const url = new URL(req.url);
    const secret = url.searchParams.get("secret");
    const headerSecret = req.headers.get("X-Telegram-Bot-Api-Secret-Token");

    if (secret !== TELEGRAM_WEBHOOK_SECRET && headerSecret !== TELEGRAM_WEBHOOK_SECRET) {
      return new Response("Unauthorized", { status: 401 });
    }

    const update = await req.json();

    const botToken = process.env.TELEGRAM_BOT_TOKEN!;
    const chatId = update.message?.chat?.id || update.message_reaction?.chat?.id;

    // Update admin last-seen on any TG activity
    await redis.set("ghost:admin:lastseen", Date.now(), { ex: 3600 });

    // Handle reactions from admin
    if (update.message_reaction) {
      const { message_id, new_reaction } = update.message_reaction;
      const emoji = new_reaction?.length > 0 ? new_reaction[0].emoji : null;
      const activeSession = await redis.get("ghost:active");
      const sessionId = (activeSession as any)?.sessionId;
      if (sessionId) {
        const mappingStr = await redis.get(`ghost:tgmap:${sessionId}:${message_id}`);
        if (mappingStr) {
          const mapping = typeof mappingStr === "string" ? JSON.parse(mappingStr) : mappingStr;
          await redis.rpush(`ghost:replies:${sessionId}`, JSON.stringify({
            id: crypto.randomUUID(), type: "reaction", targetId: mapping.webId, emoji, timestamp: Date.now()
          }));
          await redis.expire(`ghost:replies:${sessionId}`, 600);
        }
      }
      return new Response("OK");
    }

    if (!update.message) return new Response("OK");

    const { text, photo, caption } = update.message;
    const msgId = update.message.message_id;

    // Check active session
    const activeSession = await redis.get("ghost:active");
    if (!activeSession && !text?.startsWith("/")) return new Response("OK");

    const sessionId = (activeSession as any)?.sessionId;

    // ── ADMIN COMMANDS ──

    if (text === "/end") {
      if (!sessionId) return new Response("OK");
      await redis.set(`ghost:kill:${sessionId}`, "1", { ex: 30 });
      await redis.del("ghost:active");
      await redis.del(`ghost:replies:${sessionId}`);
      await redis.del(`ghost:timer:${sessionId}`);
      await promoteNextInQueue(botToken, chatId);
      await sendMsg(botToken, chatId, "🛑 Session ended.");
      return new Response("OK");
    }

    if (text === "/who") {
      if (!activeSession) {
        await sendMsg(botToken, chatId, "⚪ No active session.");
        return new Response("OK");
      }
      const s = activeSession as any;
      await sendMsg(botToken, chatId,
        `👤 *Active*: ${s.userName}\n⏰ Since: ${new Date(s.createdAt).toLocaleTimeString()}`, true);
      return new Response("OK");
    }

    if (text === "/list") {
      const queue = await redis.lrange("ghost:queue", 0, -1);
      if (queue.length === 0) {
        const activeStr = activeSession ? `✅ Active: ${(activeSession as any).userName}` : "⚪ No active session.";
        await sendMsg(botToken, chatId, activeStr + "\n📭 Queue is empty.");
      } else {
        const items = queue.map((q: any, i: number) => {
          const parsed = typeof q === "string" ? JSON.parse(q) : q;
          return `${i + 1}. ${parsed.userName} [${parsed.msgs || 0} msgs]`;
        });
        const activeStr = activeSession ? `✅ *Active*: ${(activeSession as any).userName}\n\n` : "";
        await sendMsg(botToken, chatId, `${activeStr}📋 *Queue*:\n${items.join("\n")}`, true);
      }
      return new Response("OK");
    }

    if (text === "/next") {
      if (sessionId) {
        await redis.set(`ghost:kill:${sessionId}`, "1", { ex: 30 });
        await redis.del("ghost:active");
        await redis.del(`ghost:replies:${sessionId}`);
        await redis.del(`ghost:timer:${sessionId}`);
      }
      const promoted = await promoteNextInQueue(botToken, chatId);
      if (!promoted) await sendMsg(botToken, chatId, "📭 Queue is empty.");
      return new Response("OK");
    }

    if (text?.startsWith("/pick ")) {
      const num = parseInt(text.replace("/pick ", "").trim()) - 1;
      const queue = await redis.lrange("ghost:queue", 0, -1);
      if (num < 0 || num >= queue.length) {
        await sendMsg(botToken, chatId, `❌ Invalid position. Queue has ${queue.length} users.`);
        return new Response("OK");
      }
      const picked = typeof queue[num] === "string" ? JSON.parse(queue[num] as string) : queue[num] as any;
      // Kill current active
      if (sessionId) {
        await redis.set(`ghost:kill:${sessionId}`, "1", { ex: 30 });
        await redis.del("ghost:active");
        await redis.del(`ghost:timer:${sessionId}`);
      }
      // Remove picked from queue
      const remaining = queue.filter((_: any, i: number) => i !== num);
      await redis.del("ghost:queue");
      for (const item of remaining) {
        await redis.rpush("ghost:queue", typeof item === "string" ? item : JSON.stringify(item));
      }
      if (remaining.length > 0) await redis.expire("ghost:queue", 3600);
      await redis.set("ghost:active", JSON.stringify(picked));
      // Promote picked user
      await redis.rpush(`ghost:replies:${picked.sessionId}`, JSON.stringify({
        id: crypto.randomUUID(), type: "promoted", content: "", sender: "system", timestamp: Date.now()
      }));
      await redis.expire(`ghost:replies:${picked.sessionId}`, 600);
      await sendMsg(botToken, chatId, `✅ Switched to *${picked.userName}*`, true);
      return new Response("OK");
    }

    if (text === "/kick") {
      if (!sessionId) {
        await sendMsg(botToken, chatId, "⚪ No active session to kick.");
        return new Response("OK");
      }
      await redis.set(`ghost:kill:${sessionId}`, "1", { ex: 30 });
      await redis.del("ghost:active");
      await redis.del(`ghost:replies:${sessionId}`);
      await redis.del(`ghost:timer:${sessionId}`);
      await sendMsg(botToken, chatId, "🦵 User kicked.");
      return new Response("OK");
    }

    if (text === "/endall") {
      if (sessionId) {
        await redis.set(`ghost:kill:${sessionId}`, "1", { ex: 30 });
        await redis.del("ghost:active");
        await redis.del(`ghost:replies:${sessionId}`);
        await redis.del(`ghost:timer:${sessionId}`);
      }
      await redis.del("ghost:queue");
      await sendMsg(botToken, chatId, "💥 All sessions cleared.");
      return new Response("OK");
    }

    if (text?.startsWith("/timer ")) {
      if (!sessionId) return new Response("OK");
      const arg = text.replace("/timer ", "").trim().toLowerCase();
      if (arg === "off") {
        await redis.del(`ghost:timer:${sessionId}`);
        await redis.rpush(`ghost:replies:${sessionId}`, JSON.stringify({
          id: crypto.randomUUID(), type: "timer", endsAt: null, timestamp: Date.now()
        }));
        await redis.expire(`ghost:replies:${sessionId}`, 600);
        await sendMsg(botToken, chatId, "⏱ Timer cancelled.");
      } else {
        const mins = parseFloat(arg.replace("min", "").replace("m", "").trim());
        if (isNaN(mins) || mins <= 0) {
          await sendMsg(botToken, chatId, "❌ Usage: /timer 2min or /timer off");
          return new Response("OK");
        }
        const endsAt = Date.now() + mins * 60 * 1000;
        await redis.set(`ghost:timer:${sessionId}`, JSON.stringify({ endsAt }), { ex: Math.ceil(mins * 60) + 60 });
        // Push timer event to user
        await redis.rpush(`ghost:replies:${sessionId}`, JSON.stringify({
          id: crypto.randomUUID(), type: "timer", endsAt, timestamp: Date.now()
        }));
        await redis.expire(`ghost:replies:${sessionId}`, 600);
        await sendMsg(botToken, chatId, `⏱ Timer set for *${mins} min*`, true);
      }
      return new Response("OK");
    }

    // /del command — reply to a message to delete it from the user's view
    if (text === "/del") {
      if (!sessionId || !update.message.reply_to_message) {
        await sendMsg(botToken, chatId, "❌ Reply to a message with /del to delete it.");
        return new Response("OK");
      }
      const replyMsgId = update.message.reply_to_message.message_id;
      const mappingStr = await redis.get(`ghost:tgmap:${sessionId}:${replyMsgId}`);
      if (mappingStr) {
        const mapping = typeof mappingStr === "string" ? JSON.parse(mappingStr) : mappingStr;
        await redis.rpush(`ghost:replies:${sessionId}`, JSON.stringify({
          id: crypto.randomUUID(), type: "delete", targetId: mapping.webId, timestamp: Date.now()
        }));
        await redis.expire(`ghost:replies:${sessionId}`, 600);
        await sendMsg(botToken, chatId, "🗑 Message deleted from user view.");
      } else {
        await sendMsg(botToken, chatId, "❌ Message not found in map.");
      }
      return new Response("OK");
    }

    if (!sessionId) return new Response("OK");

    // ── NORMAL ADMIN MESSAGE → forward to user ──

    let imageUrl = null;
    let content = text || caption || "";

    if (photo?.length > 0) {
      const fileId = photo[photo.length - 1].file_id;
      const fileRes = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${fileId}`);
      const fileData = await fileRes.json();
      if (fileData.ok) {
        imageUrl = `https://api.telegram.org/file/bot${botToken}/${fileData.result.file_path}`;
      }
    }

    if (!content && !imageUrl) return new Response("OK");

    // Resolve replyTo context
    let replyTo = undefined;
    if (update.message.reply_to_message) {
      const tgReplyId = update.message.reply_to_message.message_id;
      const mapStr = await redis.get(`ghost:tgmap:${sessionId}:${tgReplyId}`);
      if (mapStr) {
        const map = typeof mapStr === "string" ? JSON.parse(mapStr) : mapStr;
        replyTo = {
          id: map.webId,
          content: map.content,
          sender: map.sender === "admin" ? "ai" : "user"
        };
      }
    }

    const webMsgId = crypto.randomUUID();
    await redis.rpush(`ghost:replies:${sessionId}`, JSON.stringify({
      id: webMsgId, content, imageUrl, sender: "admin", timestamp: Date.now(), replyTo
    }));
    await redis.expire(`ghost:replies:${sessionId}`, 600);

    // Map IDs bidirectionally
    if (msgId) {
      await redis.set(`ghost:tgmap:${sessionId}:${msgId}`,
        JSON.stringify({ webId: webMsgId, content: content || "[Image]", sender: "admin" }),
        { ex: 3600 });
      await redis.set(`ghost:webmap:${sessionId}:${webMsgId}`, msgId, { ex: 3600 });
    }

    return new Response("OK");
  } catch (error) {
    console.error("Webhook Error:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}

async function promoteNextInQueue(botToken: string, chatId: number): Promise<boolean> {
  const next = await redis.lpop("ghost:queue") as any;
  if (!next) return false;
  const nextSession = typeof next === "string" ? JSON.parse(next) : next;
  await redis.set("ghost:active", JSON.stringify(nextSession));
  await redis.rpush(`ghost:replies:${nextSession.sessionId}`, JSON.stringify({
    id: crypto.randomUUID(), type: "promoted", content: "", sender: "system", timestamp: Date.now()
  }));
  await redis.expire(`ghost:replies:${nextSession.sessionId}`, 600);
  await sendMsg(botToken, String(chatId), `✅ Now talking to *${nextSession.userName}*`, true);
  return true;
}

async function sendMsg(botToken: string, chatId: string | number, text: string, markdown = false) {
  return fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, ...(markdown ? { parse_mode: "Markdown" } : {}) })
  });
}

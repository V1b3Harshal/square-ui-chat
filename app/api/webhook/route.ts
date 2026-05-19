import { redis, parseRedisJson } from "@/lib/redis";

export const runtime = "edge";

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

    // Track admin as online
    await redis.set("ghost:admin:lastseen", Date.now(), { ex: 3600 });

    // ── CALLBACK QUERY (button press) ──
    if (update.callback_query) {
      const { id: queryId, data, message } = update.callback_query;
      const chatId = message?.chat?.id;
      const msgId = message?.message_id;

      await answerCb(botToken, queryId);

      const active = await redis.get("ghost:active");
      const sessionId = parseRedisJson(active)?.sessionId;

      if (data === "cmd_kick") {
        if (sessionId) {
          await redis.set(`ghost:kill:${sessionId}`, "1", { ex: 30 });
          await redis.del("ghost:active");
          await redis.del(`ghost:timer:${sessionId}`);
          await redis.del(`ghost:replies:${sessionId}`);
        }
        await editMsg(botToken, chatId, msgId, "🦵 Session ended.");

      } else if (data?.startsWith("cmd_timer_")) {
        const arg = data.replace("cmd_timer_", "");
        if (arg === "off") {
          if (sessionId) {
            await redis.del(`ghost:timer:${sessionId}`);
            await pushReply(sessionId, { type: "timer", endsAt: null });
          }
          await editMsg(botToken, chatId, msgId, "⏱ Timer off.");
        } else {
          const mins = parseInt(arg);
          if (sessionId && !isNaN(mins)) {
            const endsAt = Date.now() + mins * 60 * 1000;
            await redis.set(`ghost:timer:${sessionId}`, JSON.stringify({ endsAt }), { ex: mins * 60 + 60 });
            await pushReply(sessionId, { type: "timer", endsAt });
          }
          await editMsg(botToken, chatId, msgId, `⏱ ${mins}m timer set.`);
        }

      } else if (data === "cmd_dismiss") {
        await delMsg(botToken, chatId, msgId);
      }

      return new Response("OK");
    }

    // ── REACTION ──
    if (update.message_reaction) {
      const { message_id, new_reaction } = update.message_reaction;
      const emoji = new_reaction?.[0]?.emoji ?? null;
      const active = await redis.get("ghost:active");
      const sessionId = parseRedisJson(active)?.sessionId;
      if (sessionId) {
        const mapStr = await redis.get(`ghost:tgmap:${sessionId}:${message_id}`);
        if (mapStr) {
          const map = typeof mapStr === "string" ? JSON.parse(mapStr) : mapStr;
          await pushReply(sessionId, { type: "reaction", targetId: map.webId, emoji });
        }
      }
      return new Response("OK");
    }

    if (!update.message) return new Response("OK");

    const { text, photo, caption } = update.message;
    const tgMsgId = update.message.message_id;
    const chatId = update.message.chat.id;

    console.log(`[webhook] Received Telegram text: "${text}"`);

    // Commands
    if (text === "/kick" || text === "/end") {
      const active = await redis.get("ghost:active");
      const sessionId = parseRedisJson(active)?.sessionId;
      if (sessionId) {
        await redis.set(`ghost:kill:${sessionId}`, "1", { ex: 30 });
        await redis.del("ghost:active");
        await redis.del(`ghost:timer:${sessionId}`);
        await redis.del(`ghost:replies:${sessionId}`);
        await sendMsg(botToken, chatId, "🦵 Session ended.");
      } else {
        await sendMsg(botToken, chatId, "⚪ No active session.");
      }
      return new Response("OK");
    }

    if (text === "/menu" || text === "/start") {
      const active = await redis.get("ghost:active");
      if (!active) {
        await sendMsg(botToken, chatId, "⚪ No active session.");
        return new Response("OK");
      }
      const s = parseRedisJson(active);
      await sendWithButtons(botToken, chatId,
        `👤 *${s?.userName}* is here`,
        [
          [
            { text: "⏱ 5m", callback_data: "cmd_timer_5" },
            { text: "⏱ 15m", callback_data: "cmd_timer_15" },
            { text: "⏱ 30m", callback_data: "cmd_timer_30" },
            { text: "⏱ off", callback_data: "cmd_timer_off" },
          ],
          [{ text: "🦵 End Session", callback_data: "cmd_kick" }],
        ]
      );
      return new Response("OK");
    }

    if (text?.startsWith("/timer ")) {
      const active = await redis.get("ghost:active");
      const sessionId = parseRedisJson(active)?.sessionId;
      if (!sessionId) return new Response("OK");
      const arg = text.replace("/timer ", "").trim().toLowerCase();
      if (arg === "off") {
        await redis.del(`ghost:timer:${sessionId}`);
        await pushReply(sessionId, { type: "timer", endsAt: null });
        await sendMsg(botToken, chatId, "⏱ Timer off.");
      } else {
        const mins = parseFloat(arg.replace("min", "").replace("m", ""));
        if (!isNaN(mins) && mins > 0) {
          const endsAt = Date.now() + mins * 60 * 1000;
          await redis.set(`ghost:timer:${sessionId}`, JSON.stringify({ endsAt }), { ex: Math.ceil(mins * 60) + 60 });
          await pushReply(sessionId, { type: "timer", endsAt });
          await sendMsg(botToken, chatId, `⏱ ${mins}m timer set.`);
        }
      }
      return new Response("OK");
    }

    if (text === "/del") {
      const active = await redis.get("ghost:active");
      const sessionId = parseRedisJson(active)?.sessionId;
      if (!sessionId || !update.message.reply_to_message) {
        await sendMsg(botToken, chatId, "❌ Reply to a message with /del");
        return new Response("OK");
      }
      const replyMsgId = update.message.reply_to_message.message_id;
      const mapStr = await redis.get(`ghost:tgmap:${sessionId}:${replyMsgId}`);
      if (mapStr) {
        const map = typeof mapStr === "string" ? JSON.parse(mapStr) : mapStr;
        await pushReply(sessionId, { type: "delete", targetId: map.webId });
        await sendMsg(botToken, chatId, "🗑 Deleted from UI.");
      }
      return new Response("OK");
    }

    // ── Normal admin message → forward to user ──
    const active = await redis.get("ghost:active");
    const sessionId = parseRedisJson(active)?.sessionId;
    if (!sessionId) {
      console.log("[webhook] No active session — dropping message");
      return new Response("OK");
    }
    console.log(`[webhook] Forwarding admin message to session ${sessionId}`);

    const { voice, audio } = update.message;
    let imageUrl = null;
    let audioUrl = null;
    let content = text || caption || "";

    // Photo
    if (photo?.length > 0) {
      const fileId = photo[photo.length - 1].file_id;
      const fileRes = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${fileId}`);
      const fileData = await fileRes.json();
      if (fileData.ok) imageUrl = `https://api.telegram.org/file/bot${botToken}/${fileData.result.file_path}`;
    }

    // Voice / audio from admin → proxy through our API to avoid CORS
    if (voice || audio) {
      const fileId = (voice || audio).file_id;
      const fileRes = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${fileId}`);
      const fileData = await fileRes.json();
      if (fileData.ok) {
        const tgFileUrl = `https://api.telegram.org/file/bot${botToken}/${fileData.result.file_path}`;
        // Wrap in our proxy so browser can load without CORS issues
        const appUrl = new URL(req.url).origin;
        audioUrl = `${appUrl}/api/audio-proxy?url=${encodeURIComponent(tgFileUrl)}`;
      }
    }

    if (!content && !imageUrl && !audioUrl) return new Response("OK");

    // Resolve reply-to
    let replyTo = undefined;
    if (update.message.reply_to_message) {
      const rid = update.message.reply_to_message.message_id;
      const mapStr = await redis.get(`ghost:tgmap:${sessionId}:${rid}`);
      if (mapStr) {
        const map = typeof mapStr === "string" ? JSON.parse(mapStr) : mapStr;
        replyTo = { id: map.webId, content: map.content, sender: map.sender === "admin" ? "ai" : "user" };
      }
    }

    const webMsgId = crypto.randomUUID();
    await pushReply(sessionId, {
      id: webMsgId, sender: "admin", content, imageUrl, audioUrl, timestamp: Date.now(), replyTo,
    });

    // Store ID mapping
    if (tgMsgId) {
      await redis.set(`ghost:tgmap:${sessionId}:${tgMsgId}`,
        JSON.stringify({ webId: webMsgId, content: content || (audioUrl ? "[Voice]" : "[Image]"), sender: "admin" }), { ex: 3600 });
      await redis.set(`ghost:webmap:${sessionId}:${webMsgId}`, tgMsgId, { ex: 3600 });
    }

    return new Response("OK");
  } catch (err) {
    console.error("Webhook error:", err);
    return new Response("Error", { status: 500 });
  }
}

async function pushReply(sessionId: string, data: object) {
  const payload = JSON.stringify({ id: crypto.randomUUID(), timestamp: Date.now(), ...data });
  await redis.rpush(`ghost:replies:${sessionId}`, payload);
  await redis.expire(`ghost:replies:${sessionId}`, 600);
  console.log(`[webhook] Pushed reply to ghost:replies:${sessionId}`);
}

async function answerCb(token: string, queryId: string) {
  return fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ callback_query_id: queryId }),
  });
}

async function sendMsg(token: string, chatId: number | string, text: string) {
  return fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text }),
  });
}

async function sendWithButtons(token: string, chatId: number | string, text: string, buttons: any[][]) {
  return fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId, text, parse_mode: "Markdown",
      reply_markup: { inline_keyboard: buttons },
    }),
  });
}

async function editMsg(token: string, chatId: number | string, msgId: number, text: string) {
  return fetch(`https://api.telegram.org/bot${token}/editMessageText`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, message_id: msgId, text }),
  });
}

async function delMsg(token: string, chatId: number | string, msgId: number) {
  return fetch(`https://api.telegram.org/bot${token}/deleteMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, message_id: msgId }),
  });
}

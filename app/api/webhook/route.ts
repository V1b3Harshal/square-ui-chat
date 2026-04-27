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

    // Update admin last-seen on any TG activity
    await redis.set("ghost:admin:lastseen", Date.now(), { ex: 3600 });

    // ── HANDLE CALLBACK QUERIES (inline button presses) ──
    if (update.callback_query) {
      const { id: queryId, data, message, from } = update.callback_query;
      const cbChatId = message?.chat?.id;

      // Always answer the callback to remove loading spinner
      await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ callback_query_id: queryId })
      });

      const activeSession = await redis.get("ghost:active");
      const sessionId = (activeSession as any)?.sessionId;

      if (data === "cmd_end") {
        if (sessionId) {
          await redis.set(`ghost:kill:${sessionId}`, "1", { ex: 30 });
          await redis.del("ghost:active");
          await redis.del(`ghost:replies:${sessionId}`);
          await redis.del(`ghost:timer:${sessionId}`);
          await promoteNextInQueue(botToken, cbChatId);
        }
        await editMsg(botToken, cbChatId, message.message_id, "🛑 Session ended.");

      } else if (data === "cmd_kick") {
        if (sessionId) {
          await redis.set(`ghost:kill:${sessionId}`, "1", { ex: 30 });
          await redis.del("ghost:active");
          await redis.del(`ghost:replies:${sessionId}`);
          await redis.del(`ghost:timer:${sessionId}`);
        }
        await editMsg(botToken, cbChatId, message.message_id, "🦵 User kicked.");

      } else if (data === "cmd_next") {
        if (sessionId) {
          await redis.set(`ghost:kill:${sessionId}`, "1", { ex: 30 });
          await redis.del("ghost:active");
          await redis.del(`ghost:replies:${sessionId}`);
          await redis.del(`ghost:timer:${sessionId}`);
        }
        const promoted = await promoteNextInQueue(botToken, cbChatId);
        if (!promoted) await editMsg(botToken, cbChatId, message.message_id, "📭 Queue is empty.");
        else await deleteMsg(botToken, cbChatId, message.message_id);

      } else if (data === "cmd_endall") {
        if (sessionId) {
          await redis.set(`ghost:kill:${sessionId}`, "1", { ex: 30 });
          await redis.del("ghost:active");
          await redis.del(`ghost:replies:${sessionId}`);
          await redis.del(`ghost:timer:${sessionId}`);
        }
        await redis.del("ghost:queue");
        await editMsg(botToken, cbChatId, message.message_id, "💥 All sessions cleared.");

      } else if (data === "cmd_list") {
        await deleteMsg(botToken, cbChatId, message.message_id);
        await sendListPanel(botToken, cbChatId);

      } else if (data?.startsWith("cmd_timer_")) {
        const mins = parseInt(data.replace("cmd_timer_", ""));
        if (sessionId) {
          const endsAt = Date.now() + mins * 60 * 1000;
          await redis.set(`ghost:timer:${sessionId}`, JSON.stringify({ endsAt }), { ex: mins * 60 + 60 });
          await redis.rpush(`ghost:replies:${sessionId}`, JSON.stringify({
            id: crypto.randomUUID(), type: "timer", endsAt, timestamp: Date.now()
          }));
          await redis.expire(`ghost:replies:${sessionId}`, 600);
        }
        await editMsg(botToken, cbChatId, message.message_id, `⏱ Timer set: *${mins} min*`, true);

      } else if (data === "cmd_timer_off") {
        if (sessionId) {
          await redis.del(`ghost:timer:${sessionId}`);
          await redis.rpush(`ghost:replies:${sessionId}`, JSON.stringify({
            id: crypto.randomUUID(), type: "timer", endsAt: null, timestamp: Date.now()
          }));
          await redis.expire(`ghost:replies:${sessionId}`, 600);
        }
        await editMsg(botToken, cbChatId, message.message_id, "⏱ Timer cancelled.");

      } else if (data?.startsWith("cmd_pick_")) {
        const pickSessionId = data.replace("cmd_pick_", "");
        // Kill current active
        if (sessionId) {
          await redis.set(`ghost:kill:${sessionId}`, "1", { ex: 30 });
          await redis.del("ghost:active");
          await redis.del(`ghost:timer:${sessionId}`);
        }
        // Find and remove from queue
        const queue = await redis.lrange("ghost:queue", 0, -1);
        let picked: any = null;
        const remaining = [];
        for (const item of queue) {
          const parsed = typeof item === "string" ? JSON.parse(item) : item;
          if (parsed.sessionId === pickSessionId) picked = parsed;
          else remaining.push(typeof item === "string" ? item : JSON.stringify(item));
        }
        await redis.del("ghost:queue");
        for (const item of remaining) await redis.rpush("ghost:queue", item);
        if (remaining.length > 0) await redis.expire("ghost:queue", 3600);

        if (picked) {
          await redis.set("ghost:active", JSON.stringify(picked));
          await redis.rpush(`ghost:replies:${picked.sessionId}`, JSON.stringify({
            id: crypto.randomUUID(), type: "promoted", content: "", sender: "system", timestamp: Date.now()
          }));
          await redis.expire(`ghost:replies:${picked.sessionId}`, 600);
          await editMsg(botToken, cbChatId, message.message_id, `✅ Switched to *${picked.userName}*`, true);
        }

      } else if (data?.startsWith("cmd_del_")) {
        // Delete message from web UI
        const targetWebId = data.replace("cmd_del_", "");
        if (sessionId) {
          await redis.rpush(`ghost:replies:${sessionId}`, JSON.stringify({
            id: crypto.randomUUID(), type: "delete", targetId: targetWebId, timestamp: Date.now()
          }));
          await redis.expire(`ghost:replies:${sessionId}`, 600);
        }
        await editMsg(botToken, cbChatId, message.message_id, "🗑 Deleted from user view.");

      } else if (data === "cmd_dismiss") {
        await deleteMsg(botToken, cbChatId, message.message_id);
      }

      return new Response("OK");
    }

    // ── HANDLE REACTIONS ──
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
    const chatId = update.message.chat.id;

    const activeSession = await redis.get("ghost:active");
    if (!activeSession && !text?.startsWith("/")) return new Response("OK");
    const sessionId = (activeSession as any)?.sessionId;

    // ── TEXT COMMANDS ──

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

    if (text === "/who" || text === "/start" || text === "/menu") {
      if (!activeSession) {
        await sendMsg(botToken, chatId, "⚪ No active session.");
        return new Response("OK");
      }
      const s = activeSession as any;
      await sendWithButtons(botToken, chatId,
        `👤 *${s.userName}* is here\n⏰ Since ${new Date(s.createdAt).toLocaleTimeString()}`,
        [
          [
            { text: "⏱ 5m", callback_data: "cmd_timer_5" },
            { text: "⏱ 15m", callback_data: "cmd_timer_15" },
            { text: "⏱ 30m", callback_data: "cmd_timer_30" },
            { text: "⏱ off", callback_data: "cmd_timer_off" },
          ],
          [
            { text: "⏭ Next", callback_data: "cmd_next" },
            { text: "🦵 Kick", callback_data: "cmd_kick" },
            { text: "📋 List", callback_data: "cmd_list" },
          ],
          [
            { text: "🛑 End Session", callback_data: "cmd_end" },
            { text: "💥 End All", callback_data: "cmd_endall" },
          ],
        ]
      );
      return new Response("OK");
    }

    if (text === "/list") {
      await sendListPanel(botToken, chatId);
      return new Response("OK");
    }

    if (text?.startsWith("/next")) {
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
        await sendMsg(botToken, chatId, `❌ Invalid. Queue has ${queue.length} users.`);
        return new Response("OK");
      }
      const picked = typeof queue[num] === "string" ? JSON.parse(queue[num] as string) : queue[num] as any;
      if (sessionId) {
        await redis.set(`ghost:kill:${sessionId}`, "1", { ex: 30 });
        await redis.del("ghost:active");
        await redis.del(`ghost:timer:${sessionId}`);
      }
      const remaining = queue.filter((_: any, i: number) => i !== num);
      await redis.del("ghost:queue");
      for (const item of remaining) await redis.rpush("ghost:queue", typeof item === "string" ? item : JSON.stringify(item));
      if (remaining.length > 0) await redis.expire("ghost:queue", 3600);
      await redis.set("ghost:active", JSON.stringify(picked));
      await redis.rpush(`ghost:replies:${picked.sessionId}`, JSON.stringify({
        id: crypto.randomUUID(), type: "promoted", content: "", sender: "system", timestamp: Date.now()
      }));
      await redis.expire(`ghost:replies:${picked.sessionId}`, 600);
      await sendMsg(botToken, chatId, `✅ Switched to *${picked.userName}*`, true);
      return new Response("OK");
    }

    if (text === "/kick") {
      if (!sessionId) { await sendMsg(botToken, chatId, "⚪ No active session."); return new Response("OK"); }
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
          await sendMsg(botToken, chatId, "❌ Usage: /timer 5min or /timer off");
          return new Response("OK");
        }
        const endsAt = Date.now() + mins * 60 * 1000;
        await redis.set(`ghost:timer:${sessionId}`, JSON.stringify({ endsAt }), { ex: Math.ceil(mins * 60) + 60 });
        await redis.rpush(`ghost:replies:${sessionId}`, JSON.stringify({
          id: crypto.randomUUID(), type: "timer", endsAt, timestamp: Date.now()
        }));
        await redis.expire(`ghost:replies:${sessionId}`, 600);
        await sendMsg(botToken, chatId, `⏱ Timer set for *${mins} min*`, true);
      }
      return new Response("OK");
    }

    // /del — reply to message to delete from web UI
    if (text === "/del") {
      if (!sessionId || !update.message.reply_to_message) {
        await sendMsg(botToken, chatId, "❌ Reply to a message with /del");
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
        await sendMsg(botToken, chatId, "🗑 Deleted from user view.");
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
      if (fileData.ok) imageUrl = `https://api.telegram.org/file/bot${botToken}/${fileData.result.file_path}`;
    }

    if (!content && !imageUrl) return new Response("OK");

    // Resolve replyTo context
    let replyTo = undefined;
    if (update.message.reply_to_message) {
      const tgReplyId = update.message.reply_to_message.message_id;
      const mapStr = await redis.get(`ghost:tgmap:${sessionId}:${tgReplyId}`);
      if (mapStr) {
        const map = typeof mapStr === "string" ? JSON.parse(mapStr) : mapStr;
        replyTo = { id: map.webId, content: map.content, sender: map.sender === "admin" ? "ai" : "user" };
      }
    }

    const webMsgId = crypto.randomUUID();
    await redis.rpush(`ghost:replies:${sessionId}`, JSON.stringify({
      id: webMsgId, content, imageUrl, sender: "admin", timestamp: Date.now(), replyTo
    }));
    await redis.expire(`ghost:replies:${sessionId}`, 600);

    // Map IDs bidirectionally + attach delete button to admin message
    if (msgId) {
      await redis.set(`ghost:tgmap:${sessionId}:${msgId}`,
        JSON.stringify({ webId: webMsgId, content: content || "[Image]", sender: "admin" }),
        { ex: 3600 });
      await redis.set(`ghost:webmap:${sessionId}:${webMsgId}`, msgId, { ex: 3600 });

      // Add a quick-delete reply button under the message
      await fetch(`https://api.telegram.org/bot${botToken}/editMessageReplyMarkup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          message_id: msgId,
          reply_markup: {
            inline_keyboard: [[
              { text: "🗑 Delete from UI", callback_data: `cmd_del_${webMsgId}` },
              { text: "✓ Dismiss", callback_data: "cmd_dismiss" }
            ]]
          }
        })
      });
    }

    return new Response("OK");
  } catch (error) {
    console.error("Webhook Error:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}

async function sendListPanel(botToken: string, chatId: number) {
  const activeSession = await redis.get("ghost:active");
  const queue = await redis.lrange("ghost:queue", 0, -1);
  const queueItems = queue.map((q: any) => typeof q === "string" ? JSON.parse(q) : q);

  let text = "";
  const buttons: any[][] = [];

  if (activeSession) {
    const s = activeSession as any;
    text += `✅ *Active*: ${s.userName}\n`;
    buttons.push([
      { text: "⏭ Next", callback_data: "cmd_next" },
      { text: "🦵 Kick", callback_data: "cmd_kick" },
      { text: "🛑 End", callback_data: "cmd_end" },
    ]);
  } else {
    text += "⚪ No active session\n";
  }

  if (queueItems.length > 0) {
    text += `\n📋 *Queue* (${queueItems.length}):\n`;
    queueItems.forEach((q: any, i: number) => {
      text += `${i + 1}. ${q.userName}${q.msgs ? ` — ${q.msgs} msgs` : ""}\n`;
      buttons.push([{ text: `👆 Talk to ${q.userName}`, callback_data: `cmd_pick_${q.sessionId}` }]);
    });
  } else {
    text += "\n📭 Queue is empty";
  }

  buttons.push([{ text: "✕ Close", callback_data: "cmd_dismiss" }]);

  await sendWithButtons(botToken, chatId, text, buttons, true);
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

  await sendWithButtons(botToken, chatId,
    `✅ Now talking to *${nextSession.userName}*`,
    [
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
    ],
    true
  );
  return true;
}

async function sendMsg(botToken: string, chatId: string | number, text: string, markdown = false) {
  return fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, ...(markdown ? { parse_mode: "Markdown" } : {}) })
  });
}

async function sendWithButtons(botToken: string, chatId: string | number, text: string, keyboard: any[][], markdown = false) {
  return fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId, text,
      ...(markdown ? { parse_mode: "Markdown" } : {}),
      reply_markup: { inline_keyboard: keyboard }
    })
  });
}

async function editMsg(botToken: string, chatId: string | number, messageId: number, text: string, markdown = false) {
  return fetch(`https://api.telegram.org/bot${botToken}/editMessageText`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId, message_id: messageId, text,
      ...(markdown ? { parse_mode: "Markdown" } : {})
    })
  });
}

async function deleteMsg(botToken: string, chatId: string | number, messageId: number) {
  return fetch(`https://api.telegram.org/bot${botToken}/deleteMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, message_id: messageId })
  });
}

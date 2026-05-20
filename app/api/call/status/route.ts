import { redis, parseRedisJson } from "@/lib/redis";

export const runtime = "edge";

async function sendTelegramMsg(token: string, chatId: string, text: string, replyMarkup?: any) {
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "Markdown",
        reply_markup: replyMarkup,
      }),
    });
    return res.json();
  } catch (err) {
    console.error("Telegram notify failed:", err);
  }
}

export async function GET(req: Request) {
  try {
    const active = await redis.get("ghost:active");
    if (!active) {
      return Response.json({ status: "idle", callInfo: null });
    }
    const activeObj = parseRedisJson(active);
    const sessionId = activeObj?.sessionId;
    if (!sessionId) {
      return Response.json({ status: "idle", callInfo: null });
    }

    const callStr = await redis.get(`ghost:call:${sessionId}`);
    if (!callStr) {
      return Response.json({ status: "idle", callInfo: null });
    }

    const callInfo = typeof callStr === "string" ? JSON.parse(callStr) : callStr;
    return Response.json({ status: callInfo.status, callInfo });
  } catch (err) {
    console.error("[call-status] GET error:", err);
    return Response.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action, sessionId } = body;

    if (!sessionId) {
      return Response.json({ error: "Missing sessionId" }, { status: 400 });
    }

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    // Retrieve active session to verify
    const active = await redis.get("ghost:active");
    if (!active) {
      return Response.json({ error: "No active session" }, { status: 403 });
    }
    const activeObj = parseRedisJson(active);
    if (activeObj?.sessionId !== sessionId) {
      return Response.json({ error: "Session displaced" }, { status: 403 });
    }

    const callKey = `ghost:call:${sessionId}`;

    if (action === "answer") {
      const callStr = await redis.get(callKey);
      if (!callStr) {
        return Response.json({ error: "No active call to answer" }, { status: 404 });
      }
      const callObj = typeof callStr === "string" ? JSON.parse(callStr) : callStr;
      callObj.status = "active";
      callObj.answeredAt = Date.now();
      
      await redis.set(callKey, JSON.stringify(callObj), { ex: 600 }); // 10 min TTL

      // Notify Telegram
      if (botToken && chatId) {
        await sendTelegramMsg(botToken, chatId, `🟢 *Call Connected!*\nUser has joined the call.`);
      }

      return Response.json({ success: true, callInfo: callObj });
    }

    if (action === "decline") {
      await redis.del(callKey);

      // Notify Telegram
      if (botToken && chatId) {
        await sendTelegramMsg(botToken, chatId, `❌ *Incoming Call Declined*\nUser declined the call.`);
      }

      // Append standard message to replies so the web chat logs it
      const systemMsg = {
        id: `call-system-${Date.now()}`,
        content: "📞 Missed Call",
        sender: "ai",
        timestamp: new Date().toISOString(),
      };
      await redis.rpush(`ghost:replies:${sessionId}`, JSON.stringify(systemMsg));

      return Response.json({ success: true });
    }

    if (action === "hangup") {
      const callStr = await redis.get(callKey);

      // Idempotent: if no call key exists, the call was already ended
      if (!callStr) {
        return Response.json({ success: true, alreadyEnded: true });
      }

      await redis.del(callKey);

      let durationText = "";
      const callObj = typeof callStr === "string" ? JSON.parse(callStr) : callStr;
      if (callObj.answeredAt) {
        const duration = Math.floor((Date.now() - callObj.answeredAt) / 1000);
        const mins = Math.floor(duration / 60);
        const secs = duration % 60;
        durationText = `\nDuration: ${mins}m ${secs}s`;
      }

      // Notify Telegram
      if (botToken && chatId) {
        await sendTelegramMsg(botToken, chatId, `🟥 *Call Ended*${durationText}`);
      }

      // Append standard message to replies
      const systemMsg = {
        id: `call-system-${Date.now()}`,
        content: `📞 Call Ended${durationText}`,
        sender: "ai",
        timestamp: new Date().toISOString(),
      };
      await redis.rpush(`ghost:replies:${sessionId}`, JSON.stringify(systemMsg));

      return Response.json({ success: true });
    }

    if (action === "initiate") {
      const { type } = body;
      const callType = type === "video" ? "video" : "audio";
      const roomName = `ghost_${sessionId}_${Date.now().toString().slice(-4)}`;

      const newCall = {
        sessionId,
        roomName,
        type: callType,
        status: "ringing",
        initiatedBy: "user",
        createdAt: Date.now(),
        answeredAt: null,
      };

      await redis.set(callKey, JSON.stringify(newCall), { ex: 600 }); // 10 min TTL

      // Notify Telegram bot with inline action buttons to join instantly
      if (botToken && chatId) {
        const livekitPublicUrl = process.env.NEXT_PUBLIC_LIVEKIT_URL || "";
        // We'll generate a secure link that redirects the admin into the call
        const webUrl = `${process.env.NEXT_PUBLIC_APP_URL || "https://ghostchat.example.com"}/api/call/admin-join?room=${roomName}&sessionId=${sessionId}`;

        const text = `🔔 *Incoming Call from User!*\nFormat: ${callType.toUpperCase()} call\nClick below to answer and join the call.`;
        const replyMarkup = {
          inline_keyboard: [
            [
              { text: "🤙 Answer Call (Web UI)", url: webUrl },
            ]
          ]
        };
        await sendTelegramMsg(botToken, chatId, text, replyMarkup);
      }

      return Response.json({ success: true, callInfo: newCall });
    }

    return Response.json({ error: "Invalid action" }, { status: 400 });
  } catch (err: any) {
    console.error("[call-status] POST error:", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

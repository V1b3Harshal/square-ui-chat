import { Redis } from "@upstash/redis";

export const runtime = "edge";

const redis = Redis.fromEnv();
const TELEGRAM_WEBHOOK_SECRET = process.env.TELEGRAM_WEBHOOK_SECRET;

export async function POST(req: Request) {
  try {
    // 1. Verify Secret from query params
    const url = new URL(req.url);
    const secret = url.searchParams.get("secret");
    
    // Also support Telegram's X-Telegram-Bot-Api-Secret-Token header
    const headerSecret = req.headers.get("X-Telegram-Bot-Api-Secret-Token");
    
    if (secret !== TELEGRAM_WEBHOOK_SECRET && headerSecret !== TELEGRAM_WEBHOOK_SECRET) {
      return new Response("Unauthorized", { status: 401 });
    }

    const update = await req.json();
    
    // Only process messages
    if (!update.message) {
      return new Response("OK");
    }

    const { text, photo, caption, reply_to_message } = update.message;
    const tgMessageId = update.message.message_id;

    // Check if there is an active session
    const session = await redis.get(`ghost:active`);
    if (!session) {
      return new Response("OK");
    }

    const sessionId = (session as any).sessionId;
    const botToken = process.env.TELEGRAM_BOT_TOKEN;

    // Handle /end command (kill switch)
    if (text === "/end") {
      await redis.set(`ghost:kill:${sessionId}`, "1", { ex: 30 });
      await redis.del(`ghost:active`);
      await redis.del(`ghost:replies:${sessionId}`);
      
      await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: update.message.chat.id,
          text: "🛑 Session ended."
        })
      });
      return new Response("OK");
    }

    if (text === "/who") {
      const name = (session as any).userName || "Unknown";
      const created = (session as any).createdAt ? new Date((session as any).createdAt).toLocaleString() : "Unknown";
      await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: update.message.chat.id,
          text: `👤 *Current User*: ${name}\n⏰ *Since*: ${created}`,
          parse_mode: "Markdown"
        })
      });
      return new Response("OK");
    }

    let imageUrl = null;
    let content = text || caption || "";

    // If there is a photo, fetch the file path from Telegram
    if (photo && photo.length > 0) {
      const fileId = photo[photo.length - 1].file_id; // highest resolution
      
      const fileResponse = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${fileId}`);
      const fileData = await fileResponse.json();
      
      if (fileData.ok) {
        imageUrl = `https://api.telegram.org/file/bot${botToken}/${fileData.result.file_path}`;
      }
    }

    if (!content && !imageUrl) {
      return new Response("OK");
    }

    // ── Detect Telegram reply-to-message and map to web message ──
    let replyTo = undefined;
    if (reply_to_message) {
      const repliedTgMsgId = reply_to_message.message_id;
      // Look up the mapping to find the original web message
      const mapping = await redis.get(`ghost:tgmap:${sessionId}:${repliedTgMsgId}`);
      if (mapping) {
        const parsed = typeof mapping === "string" ? JSON.parse(mapping) : mapping;
        replyTo = {
          id: parsed.webId,
          content: parsed.content || "",
          sender: parsed.sender === "admin" ? "ai" : "user",
        };
      }
    }

    // Store reply in Redis list for the polling endpoint to pick up
    const webMsgId = crypto.randomUUID();
    const replyPayload = {
      id: webMsgId,
      content,
      imageUrl,
      sender: "admin",
      timestamp: Date.now(),
      replyTo,
    };
    
    await redis.rpush(`ghost:replies:${sessionId}`, JSON.stringify(replyPayload));
    await redis.expire(`ghost:replies:${sessionId}`, 600);

    // Store this admin message's TG ID mapping so user can reply to it too
    if (tgMessageId) {
      await redis.set(
        `ghost:tgmap:${sessionId}:${tgMessageId}`,
        JSON.stringify({ webId: webMsgId, content: content || "[Image]", sender: "admin" }),
        { ex: 600 }
      );
    }

    return new Response("OK");
  } catch (error) {
    console.error("Webhook Error:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}

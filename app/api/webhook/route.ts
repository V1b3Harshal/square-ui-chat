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
    
    // Check if there is an active session
    const session = await redis.get(`ghost:active`);
    if (!session) {
      return new Response("OK");
    }
    const sessionId = (session as any).sessionId;

    // Handle reactions
    if (update.message_reaction) {
      const { message_id, new_reaction } = update.message_reaction;
      const emoji = new_reaction && new_reaction.length > 0 ? new_reaction[0].emoji : null;
      
      const mappingStr = await redis.get(`ghost:tgmap:${sessionId}:${message_id}`);
      if (mappingStr) {
        const mapping = typeof mappingStr === 'string' ? JSON.parse(mappingStr) : mappingStr;
        const reactionPayload = {
          id: crypto.randomUUID(),
          type: "reaction",
          targetId: mapping.webId,
          emoji,
          timestamp: Date.now()
        };
        await redis.rpush(`ghost:replies:${sessionId}`, JSON.stringify(reactionPayload));
      }
      return new Response("OK");
    }

    // Only process messages
    if (!update.message) {
      return new Response("OK");
    }

    const { text, photo, caption } = update.message;



    // Handle /end command (kill switch)
    if (text === "/end") {
      // Set kill flag in Redis — the polling endpoint will pick this up
      await redis.set(`ghost:kill:${sessionId}`, "1", { ex: 30 });
      await redis.del(`ghost:active`);
      // Clean up replies list
      await redis.del(`ghost:replies:${sessionId}`);
      
      const botToken = process.env.TELEGRAM_BOT_TOKEN;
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
      const botToken = process.env.TELEGRAM_BOT_TOKEN;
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

    // If there is a photo, we need to fetch the file path from Telegram
    if (photo && photo.length > 0) {
      const fileId = photo[photo.length - 1].file_id; // Get highest resolution
      const botToken = process.env.TELEGRAM_BOT_TOKEN;
      
      const fileResponse = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${fileId}`);
      const fileData = await fileResponse.json();
      
      if (fileData.ok) {
        imageUrl = `https://api.telegram.org/file/bot${botToken}/${fileData.result.file_path}`;
      }
    }

    if (!content && !imageUrl) {
      return new Response("OK");
    }

    let replyTo = undefined;
    if (update.message.reply_to_message) {
      const tgMsgId = update.message.reply_to_message.message_id;
      const mappingStr = await redis.get(`ghost:tgmap:${sessionId}:${tgMsgId}`);
      if (mappingStr) {
        const mapping = typeof mappingStr === 'string' ? JSON.parse(mappingStr) : mappingStr;
        replyTo = {
          id: mapping.webId,
          content: mapping.content,
          sender: mapping.sender === "admin" ? "ai" : "user"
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
      replyTo
    };
    
    await redis.rpush(`ghost:replies:${sessionId}`, JSON.stringify(replyPayload));
    // Set TTL on the replies list (auto-cleanup)
    await redis.expire(`ghost:replies:${sessionId}`, 600);

    // Map admin's message ID so the user can reply to it from the web
    if (update.message.message_id) {
      await redis.set(
        `ghost:tgmap:${sessionId}:${update.message.message_id}`,
        JSON.stringify({ webId: webMsgId, content: content || "[Image]", sender: "admin" }),
        { ex: 3600 }
      );
      await redis.set(`ghost:webmap:${sessionId}:${webMsgId}`, update.message.message_id, { ex: 3600 });
    }

    return new Response("OK");
  } catch (error) {
    console.error("Webhook Error:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}

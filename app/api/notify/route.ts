import { Redis } from "@upstash/redis";

export const runtime = "edge";

const redis = Redis.fromEnv();
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "";
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || "";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { sessionId, type, content, imageUrl, replyTo } = body;

    if (!sessionId) {
      return new Response("Missing sessionId", { status: 400 });
    }

    // Verify session
    const session = await redis.get(`ghost:active`);
    if (!session || (session as any).sessionId !== sessionId) {
      return new Response("Unauthorized", { status: 403 });
    }

    if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
      return new Response("Telegram not configured", { status: 500 });
    }

    let text = "";

    if (type === "message") {
      // If replying to a specific message, include quoted context
      if (replyTo && replyTo.content) {
        text = `> ${replyTo.content.slice(0, 100)}${replyTo.content.length > 100 ? '...' : ''}\n\n${content || '[Image attached]'}`;
      } else {
        text = content || "[Image attached]";
      }
    } else if (type === "disconnect") {
      text = `❌ *Session Disconnected*\nUser left the chat.`;
      await redis.del(`ghost:active`); // Clear session immediately
    } else if (type === "typing") {
      // Just acknowledge the request, actual typing indicator in Telegram isn't necessary
      return new Response("OK", { status: 200 });
    } else {
      return new Response("Unknown type", { status: 400 });
    }

    // Forward to Telegram
    if (imageUrl && type === "message") {
        await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendPhoto`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: TELEGRAM_CHAT_ID,
            photo: imageUrl,
            caption: text,
            parse_mode: "Markdown"
          })
        });
    } else if (text) {
        await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: TELEGRAM_CHAT_ID,
            text,
            parse_mode: "Markdown"
          })
        });
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });

  } catch (error) {
    console.error("Notify Error:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}

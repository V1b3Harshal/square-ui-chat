import { pusherServer } from "@/lib/pusher";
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

    const { text, photo, caption } = update.message;

    // Check if there is an active session
    const session = await redis.get(`ghost:active`);
    if (!session) {
      return new Response("OK");
    }

    const sessionId = (session as any).sessionId;

    // Handle /end command (kill switch)
    if (text === "/end") {
      await pusherServer.trigger(`private-ghost-${sessionId}`, "kill", {});
      await redis.del(`ghost:active`);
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

    // Send payload to Pusher
    await pusherServer.trigger(`private-ghost-${sessionId}`, "ghost-message", {
      id: crypto.randomUUID(),
      content,
      imageUrl,
      sender: "admin",
      timestamp: Date.now()
    });

    return new Response("OK");
  } catch (error) {
    console.error("Webhook Error:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}

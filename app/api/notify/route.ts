import { Redis } from "@upstash/redis";

export const runtime = "edge";

const redis = Redis.fromEnv();
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "";
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || "";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { sessionId, type, content, imageUrl, replyTo, messageId } = body;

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
    } else if (type === "reaction") {
      const { targetId, emoji } = body;
      const tgMsgId = await redis.get(`ghost:webmap:${sessionId}:${targetId}`);
      if (tgMsgId) {
        await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setMessageReaction`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: TELEGRAM_CHAT_ID,
            message_id: tgMsgId,
            reaction: emoji ? [{ type: "emoji", emoji }] : []
          })
        });
      }
      return new Response("OK");
    } else {
      return new Response("Unknown type", { status: 400 });
    }

    // Forward to Telegram
    let tgResponse;
    if (imageUrl && type === "message") {
      // Parse data URI to Blob
      const matches = imageUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
      if (matches && matches.length === 3) {
        const mimeType = matches[1];
        const base64Data = matches[2];
        const binaryStr = atob(base64Data);
        const bytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i++) {
          bytes[i] = binaryStr.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: mimeType });

        const formData = new FormData();
        formData.append("chat_id", TELEGRAM_CHAT_ID);
        formData.append("photo", blob, "image.jpg");
        if (text) formData.append("caption", text);
        formData.append("parse_mode", "Markdown");

        tgResponse = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendPhoto`, {
          method: "POST",
          body: formData
        });
      } else {
        // Fallback if not base64
        tgResponse = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendPhoto`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: TELEGRAM_CHAT_ID,
            photo: imageUrl,
            caption: text,
            parse_mode: "Markdown"
          })
        });
      }
    } else if (text) {
        tgResponse = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: TELEGRAM_CHAT_ID,
            text,
            parse_mode: "Markdown"
          })
        });
    }

    if (tgResponse && tgResponse.ok && messageId) {
      const tgData = await tgResponse.json();
      if (tgData.ok && tgData.result.message_id) {
        await redis.set(
          `ghost:tgmap:${sessionId}:${tgData.result.message_id}`,
          JSON.stringify({ webId: messageId, content: content || "[Image]", sender: "user" }),
          { ex: 3600 }
        );
        await redis.set(`ghost:webmap:${sessionId}:${messageId}`, tgData.result.message_id, { ex: 3600 });
      }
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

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

    if (type === "message") {
      // Build the text content
      let text = "";
      if (replyTo && replyTo.content) {
        text = `> ${replyTo.content.slice(0, 100)}${replyTo.content.length > 100 ? '...' : ''}\n\n${content || ''}`;
      } else {
        text = content || "";
      }

      let tgMessageId: number | null = null;

      // Handle image sending
      if (imageUrl) {
        const isBase64 = imageUrl.startsWith("data:");

        if (isBase64) {
          // Convert base64 to Blob and send via multipart/form-data
          const base64Data = imageUrl.split(",")[1];
          const mimeMatch = imageUrl.match(/data:([^;]+);/);
          const mimeType = mimeMatch ? mimeMatch[1] : "image/png";
          const ext = mimeType.split("/")[1] || "png";

          const binaryStr = atob(base64Data);
          const bytes = new Uint8Array(binaryStr.length);
          for (let i = 0; i < binaryStr.length; i++) {
            bytes[i] = binaryStr.charCodeAt(i);
          }
          const blob = new Blob([bytes], { type: mimeType });

          const formData = new FormData();
          formData.append("chat_id", TELEGRAM_CHAT_ID);
          formData.append("photo", blob, `photo.${ext}`);
          if (text.trim()) {
            formData.append("caption", text);
          }

          const res = await fetch(
            `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendPhoto`,
            { method: "POST", body: formData }
          );
          const resData = await res.json();
          if (resData.ok) {
            tgMessageId = resData.result.message_id;
          }
        } else {
          // Regular URL — send directly
          const res = await fetch(
            `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendPhoto`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                chat_id: TELEGRAM_CHAT_ID,
                photo: imageUrl,
                caption: text.trim() || undefined,
              }),
            }
          );
          const resData = await res.json();
          if (resData.ok) {
            tgMessageId = resData.result.message_id;
          }
        }
      } else if (text.trim()) {
        // Text-only message
        const res = await fetch(
          `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chat_id: TELEGRAM_CHAT_ID,
              text,
            }),
          }
        );
        const resData = await res.json();
        if (resData.ok) {
          tgMessageId = resData.result.message_id;
        }
      }

      // Store TG message_id → web message mapping for reply tracking
      if (tgMessageId && messageId) {
        await redis.set(
          `ghost:tgmap:${sessionId}:${tgMessageId}`,
          JSON.stringify({ webId: messageId, content: content || "[Image]", sender: "user" }),
          { ex: 600 }
        );
      }
    } else if (type === "disconnect") {
      await redis.del(`ghost:active`);
      await fetch(
        `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: TELEGRAM_CHAT_ID,
            text: `❌ *Session Disconnected*\nUser left the chat.`,
            parse_mode: "Markdown",
          }),
        }
      );
    } else if (type === "typing") {
      return new Response("OK", { status: 200 });
    } else {
      return new Response("Unknown type", { status: 400 });
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Notify Error:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}

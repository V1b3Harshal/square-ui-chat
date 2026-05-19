import { redis, parseRedisJson } from "@/lib/redis";

export const runtime = "edge";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { sessionId, type, content, imageUrl, replyTo, messageId, userName, targetId, emoji, audioBase64, mimeType } = body;

    if (!sessionId) return new Response("Missing sessionId", { status: 400 });

    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
    const CHAT_ID = process.env.TELEGRAM_CHAT_ID!;

    // ── DISCONNECT ──
    if (type === "disconnect") {
      const active = await redis.get("ghost:active");
      if (parseRedisJson(active)?.sessionId === sessionId) {
        await redis.del("ghost:active");
        await redis.del(`ghost:replies:${sessionId}`);
        await redis.del(`ghost:timer:${sessionId}`);
        await tgMsg(BOT_TOKEN, CHAT_ID, `👋 *${userName || "User"}* left.`, true);
      }
      return new Response("OK");
    }

    // ── REACTION ──
    if (type === "reaction") {
      const tgMsgId = await redis.get<string>(`ghost:webmap:${sessionId}:${targetId}`);
      if (tgMsgId) {
        await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/setMessageReaction`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: CHAT_ID,
            message_id: Number(tgMsgId),
            reaction: emoji ? [{ type: "emoji", emoji }] : [],
          }),
        });
      }
      return new Response("OK");
    }

    // ── VOICE ──
    if (type === "voice") {
      const active = await redis.get("ghost:active");
      if (parseRedisJson(active)?.sessionId !== sessionId) return Response.json({ success: false });

      if (!audioBase64) return Response.json({ success: false });

      // Decode base64 → binary → Blob
      const binary = atob(audioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const ext = (mimeType || "audio/webm").includes("ogg") ? "ogg" : "webm";
      const blob = new Blob([bytes], { type: mimeType || "audio/webm" });

      const form = new FormData();
      form.append("chat_id", CHAT_ID);
      form.append("voice", blob, `voice.${ext}`);

      const tgRes = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendVoice`, {
        method: "POST", body: form,
      });

      if (tgRes.ok) {
        const tgData = await tgRes.json();
        const tgMsgId = tgData.result?.message_id;
        const webId = messageId || crypto.randomUUID();
        if (tgMsgId) {
          await redis.set(`ghost:tgmap:${sessionId}:${tgMsgId}`,
            JSON.stringify({ webId, content: "[Voice]", sender: "user" }), { ex: 3600 });
          await redis.set(`ghost:webmap:${sessionId}:${webId}`, tgMsgId, { ex: 3600 });
        }
      }
      return Response.json({ success: true });
    }

    // ── MESSAGE ──
    if (type === "message") {
      const active = await redis.get("ghost:active");
      const activeId = parseRedisJson(active)?.sessionId;

      // Only deliver if this session is still active
      if (activeId !== sessionId) {
        return Response.json({ success: false, reason: "not_active" });
      }

      let text = content || "";
      if (replyTo?.content) {
        text = `> ${replyTo.content.slice(0, 100)}${replyTo.content.length > 100 ? "…" : ""}\n\n${content || "[Image]"}`;
      }

      let tgResponse;
      if (imageUrl?.startsWith("data:")) {
        // Upload image
        const mimeMatch = imageUrl.match(/data:([^;]+);base64,(.+)/);
        if (mimeMatch) {
          const [, mime, b64] = mimeMatch;
          const ext = mime.split("/")[1] || "jpg";
          const blob = b64ToBlob(b64, mime);
          const form = new FormData();
          form.append("chat_id", CHAT_ID);
          form.append("photo", blob, `photo.${ext}`);
          if (text) form.append("caption", text);
          tgResponse = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`, {
            method: "POST", body: form,
          });
        }
      } else {
        if (!text) return Response.json({ success: true });
        tgResponse = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: CHAT_ID, text }),
        });
      }

      // Map message IDs for reactions & /del
      if (tgResponse?.ok) {
        const tgData = await tgResponse.json();
        const tgMsgId = tgData.result?.message_id;
        const webId = messageId || crypto.randomUUID();
        if (tgMsgId) {
          await redis.set(`ghost:tgmap:${sessionId}:${tgMsgId}`,
            JSON.stringify({ webId, content: text, sender: "user" }), { ex: 3600 });
          await redis.set(`ghost:webmap:${sessionId}:${webId}`, tgMsgId, { ex: 3600 });
        }
      }

      return Response.json({ success: true });
    }

    return new Response("Unknown type", { status: 400 });
  } catch (err) {
    console.error("Notify error:", err);
    return new Response("Error", { status: 500 });
  }
}

async function tgMsg(token: string, chatId: string, text: string, markdown = false) {
  return fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, ...(markdown ? { parse_mode: "Markdown" } : {}) }),
  });
}

function b64ToBlob(base64: string, mimeType: string): Blob {
  const binaryStr = atob(base64);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i);
  return new Blob([bytes], { type: mimeType });
}

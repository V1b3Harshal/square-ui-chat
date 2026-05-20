import { redis, parseRedisJson } from "@/lib/redis";

export const runtime = "edge";

export async function POST(req: Request) {
  try {
    const { sessionId, action } = await req.json();

    if (!sessionId) return new Response("Missing sessionId", { status: 400 });
    if (!action) return new Response("Missing action", { status: 400 });

    const active = await redis.get("ghost:active");
    const activeSession = parseRedisJson(active);

    if (activeSession?.sessionId !== sessionId) {
      return Response.json({ success: false, reason: "not_active" });
    }

    const userName = activeSession.userName || "User";
    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
    const CHAT_ID = process.env.TELEGRAM_CHAT_ID!;

    const callKey = `ghost:call:${sessionId}`;
    const callStateStr = await redis.get(callKey);

    if (action === "accept") {
      if (callStateStr) {
        const state = typeof callStateStr === "string" ? JSON.parse(callStateStr) : callStateStr;
        state.status = "accepted";
        await redis.set(callKey, JSON.stringify(state), { ex: 3600 });
      }

      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: CHAT_ID,
          text: `✅ *${userName}* accepted the call and is joining!`,
          parse_mode: "Markdown",
        }),
      });

      return Response.json({ success: true });
    } else if (action === "decline") {
      await redis.del(callKey);

      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: CHAT_ID,
          text: `❌ *${userName}* declined the call.`,
          parse_mode: "Markdown",
        }),
      });

      // Clear queue
      const payload = JSON.stringify({
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        type: "call_ended",
      });
      await redis.rpush(`ghost:replies:${sessionId}`, payload);

      return Response.json({ success: true });
    }

    return new Response("Invalid action", { status: 400 });
  } catch (err) {
    console.error("Respond call error:", err);
    return new Response("Internal Server Error", { status: 500 });
  }
}

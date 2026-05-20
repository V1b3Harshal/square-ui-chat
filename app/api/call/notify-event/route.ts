import { redis } from "@/lib/redis";

export const runtime = "edge";

export async function POST(req: Request) {
  try {
    const { sessionId, event, roomName } = await req.json();

    if (!sessionId) return new Response("Missing sessionId", { status: 400 });
    if (!event) return new Response("Missing event", { status: 400 });

    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
    const CHAT_ID = process.env.TELEGRAM_CHAT_ID!;

    let text = "";
    if (event === "user_joined") {
      text = `👤 *User joined the call* (${roomName})`;
    } else if (event === "admin_joined") {
      text = `👨‍💻 *Admin joined the call* (${roomName})`;
    } else if (event === "user_left") {
      text = `👤 *User left the call* (${roomName})`;
    } else if (event === "admin_left") {
      text = `👨‍💻 *Admin left the call* (${roomName})`;
    } else if (event === "call_ended") {
      text = `🛑 *Call ended* (${roomName})`;

      // Delete from Redis
      await redis.del(`ghost:call:${sessionId}`);

      // Push call_ended to user's stream in case they didn't trigger it
      const payload = JSON.stringify({
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        type: "call_ended",
        roomName,
      });
      await redis.rpush(`ghost:replies:${sessionId}`, payload);
    }

    if (text) {
      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: CHAT_ID,
          text,
          parse_mode: "Markdown",
        }),
      });
    }

    return Response.json({ success: true });
  } catch (err) {
    console.error("Notify event error:", err);
    return new Response("Internal Server Error", { status: 500 });
  }
}

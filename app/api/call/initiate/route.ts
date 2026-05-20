import { redis, parseRedisJson } from "@/lib/redis";

export const runtime = "edge";

export async function POST(req: Request) {
  try {
    const { sessionId, roomName } = await req.json();

    if (!sessionId) return new Response("Missing sessionId", { status: 400 });
    if (!roomName) return new Response("Missing roomName", { status: 400 });

    const active = await redis.get("ghost:active");
    const activeSession = parseRedisJson(active);

    if (activeSession?.sessionId !== sessionId) {
      return Response.json({ success: false, reason: "not_active" });
    }

    const userName = activeSession.userName || "User";

    // Set call status in Redis (expires in 60s if not answered)
    const callState = {
      status: "ringing",
      roomName,
      caller: "user",
      timestamp: Date.now(),
    };
    await redis.set(`ghost:call:${sessionId}`, JSON.stringify(callState), { ex: 60 });

    // Send Telegram Notification
    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
    const CHAT_ID = process.env.TELEGRAM_CHAT_ID!;

    const host = req.headers.get("host") || "localhost:3000";
    const isLocal = host.includes("localhost") || host.includes("127.0.0.1");
    const proto = isLocal ? "http" : "https";
    const joinUrl = `${proto}://${host}/?sessionId=${sessionId}&joinCall=${roomName}&role=admin`;

    await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: CHAT_ID,
        text: `📞 *Incoming Call from ${userName}*\nWould you like to accept?`,
        parse_mode: "Markdown",
        reply_markup: {
          inline_keyboard: [
            [
              { text: "✅ Accept Call", url: joinUrl },
              { text: "❌ Decline", callback_data: `cmd_call_deny_${sessionId}` }
            ]
          ]
        }
      }),
    });

    return Response.json({ success: true });
  } catch (err) {
    console.error("Initiate call error:", err);
    return new Response("Internal Server Error", { status: 500 });
  }
}

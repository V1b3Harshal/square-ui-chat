import { redis, parseRedisJson } from "@/lib/redis";

export const runtime = "edge";
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "";
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || "";

const controlButtons = [
  [
    { text: "⏱ 5m", callback_data: "cmd_timer_5" },
    { text: "⏱ 15m", callback_data: "cmd_timer_15" },
    { text: "⏱ 30m", callback_data: "cmd_timer_30" },
    { text: "⏱ off", callback_data: "cmd_timer_off" },
  ],
  [
    { text: "🦵 End Session", callback_data: "cmd_kick" },
  ],
];

export async function POST(req: Request) {
  try {
    const { userName = "User" } = await req.json();

    // Rate limit by IP
    const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "unknown";
    const attempts = await redis.get<number>(`ratelimit:${ip}`) || 0;
    if (attempts >= 5) {
      return Response.json({ error: "Too many attempts" }, { status: 429 });
    }
    await redis.set(`ratelimit:${ip}`, attempts + 1, { ex: 60 });

    // Kill any existing active session — latest user wins
    const existing = await redis.get("ghost:active");
    const old = parseRedisJson(existing);
    if (old) {
      const oldId = old?.sessionId;
      const oldName = old?.userName || "Someone";
      const oldAge = old?.createdAt ? Math.round((Date.now() - old.createdAt) / 1000) : null;
      const ageStr = oldAge != null
        ? oldAge < 60 ? `${oldAge}s ago` : `${Math.round(oldAge / 60)}m ago`
        : "";
      if (oldId) {
        // Signal old session
        await redis.set(`ghost:kill:${oldId}`, "replaced", { ex: 30 });
        await redis.del(`ghost:timer:${oldId}`);
        await redis.del(`ghost:replies:${oldId}`);
        // Notify admin
        if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
          await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chat_id: TELEGRAM_CHAT_ID,
              text: `💨 *${oldName}* left ${ageStr ? `(joined ${ageStr})` : ""} — replaced by *${userName}*`,
              parse_mode: "Markdown",
            }),
          });
        }
      }
    }

    // Create new session
    const sessionId = crypto.randomUUID();
    const sessionData = { sessionId, userName, createdAt: Date.now() };
    await redis.set("ghost:active", JSON.stringify(sessionData), { ex: 7200 });

    // Notify admin with control panel
    if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
      await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHAT_ID,
          text: `🚨 *${userName}* is here`,
          parse_mode: "Markdown",
          reply_markup: { inline_keyboard: controlButtons },
        }),
      });
    }

    // Fetch active status
    const statusStr = await redis.get("ghost:status");
    let statusInfo = null;
    if (statusStr) {
      const status = typeof statusStr === "string" ? JSON.parse(statusStr) : statusStr;
      if (Date.now() > status.endsAt) {
        await redis.del("ghost:status");
      } else {
        statusInfo = { text: status.text, endsAt: status.endsAt };
      }
    }

    console.log(`[activate] Session ${sessionId} created for ${userName}`);
    return Response.json({ sessionId, status: "active", statusInfo });
  } catch (err) {
    console.error("Activate error:", err);
    return Response.json({ error: "Server error" }, { status: 500 });
  }
}

import { Redis } from "@upstash/redis";

export const runtime = 'edge';

const redis = Redis.fromEnv();
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "";
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || "";

const controlButtons = [
  [
    { text: "⏱ 5m", callback_data: "cmd_timer_5" },
    { text: "⏱ 15m", callback_data: "cmd_timer_15" },
    { text: "⏱ 30m", callback_data: "cmd_timer_30" },
  ],
  [
    { text: "⏭ Next", callback_data: "cmd_next" },
    { text: "🦵 Kick", callback_data: "cmd_kick" },
    { text: "📋 List", callback_data: "cmd_list" },
  ],
  [{ text: "🛑 End Session", callback_data: "cmd_end" }]
];

export async function POST(req: Request) {
  try {
    const { code, userName = "Unknown" } = await req.json();

    // Get client IP for rate limiting
    const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "unknown-ip";
    const rateLimitKey = `ratelimit:${ip}`;

    const attempts = await redis.get<number>(rateLimitKey) || 0;
    if (attempts >= 3) {
      return Response.json({ error: "Too many attempts" }, { status: 429 });
    }

    const sessionId = crypto.randomUUID();

    // Check if there's already an active session
    const existingSession = await redis.get("ghost:active");

    if (existingSession) {
      // ── QUEUE THIS USER ──
      // Don't reject them — slot them into the waiting queue
      const queue = await redis.lrange("ghost:queue", 0, -1);
      const position = queue.length + 1;

      const sessionData = {
        sessionId,
        userName,
        createdAt: Date.now(),
        msgs: 0,
      };
      await redis.rpush("ghost:queue", JSON.stringify(sessionData));
      await redis.expire("ghost:queue", 3600);

      // Notify admin with View Queue button
      if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
        await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: TELEGRAM_CHAT_ID,
            text: `📬 *New user in queue* [#${position}]\n👤 *${userName}*`,
            parse_mode: "Markdown",
            reply_markup: { inline_keyboard: [[{ text: "📋 View Queue", callback_data: "cmd_list" }]] }
          })
        });
      }

      return Response.json({ sessionId, status: "queued", position }, { status: 200 });
    }

    // ── NO ACTIVE SESSION — become active ──
    const sessionData = {
      sessionId,
      userName,
      createdAt: Date.now(),
    };
    await redis.set("ghost:active", JSON.stringify(sessionData), { ex: 600 });

    // Notify admin with control panel buttons
    if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
      await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHAT_ID,
          text: `🚨 *Ghost Mode Activated*\n👤 *${userName}*\nSession: \`${sessionId}\``,
          parse_mode: "Markdown",
          reply_markup: { inline_keyboard: controlButtons }
        })
      });
    }

    return Response.json({ sessionId, status: "active" }, { status: 200 });

  } catch (error) {
    console.error("Activation Error:", error);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

import { redis, parseRedisJson } from "@/lib/redis";

export const runtime = "edge";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const sessionId = url.searchParams.get("sessionId");
    if (!sessionId) return new Response("Missing sessionId", { status: 400 });

    // Check active session
    const active = await redis.get("ghost:active");
    const activeObj = parseRedisJson(active);
    const activeId = activeObj?.sessionId;

    // Check kill flag (either kicked or replaced by new user)
    const killReason = await redis.get(`ghost:kill:${sessionId}`);
    if (killReason) {
      await redis.del(`ghost:kill:${sessionId}`);
      return Response.json({
        killed: true,
        reason: killReason,
        messages: [],
      });
    }

    // If not the active session and another session IS active, we're displaced
    if (activeId && activeId !== sessionId) {
      return Response.json({ killed: true, reason: "replaced", messages: [] });
    }

    // If no active session at all (key expired without replacement), just kill quietly
    if (!activeId) {
      return Response.json({ killed: true, reason: "expired", messages: [] });
    }

    // Active session — collect replies
    const msgs = await redis.lrange(`ghost:replies:${sessionId}`, 0, -1);
    if (msgs.length > 0) {
      console.log(`[ghost-poll] ${msgs.length} message(s) for ${sessionId}`);
      await redis.del(`ghost:replies:${sessionId}`);
    }

    // Timer info
    const timerStr = await redis.get(`ghost:timer:${sessionId}`);
    let timerInfo = null;
    if (timerStr) {
      const timer = typeof timerStr === "string" ? JSON.parse(timerStr) : timerStr;
      if (Date.now() > timer.endsAt) {
        // Timer expired
        await redis.del(`ghost:timer:${sessionId}`);
        await redis.set(`ghost:kill:${sessionId}`, "1", { ex: 10 });
        await redis.del("ghost:active");
        return Response.json({ killed: true, reason: "timer", messages: [] });
      }
      timerInfo = { endsAt: timer.endsAt };
    }

    // Admin last seen
    const adminLastSeen = await redis.get("ghost:admin:lastseen");

    // Inactivity checking: Auto-end session after 3 minutes of admin inactivity
    // BUT skip this check if there's an active video call — calls keep the session alive
    const activeCallStr = await redis.get(`ghost:call:${sessionId}`);
    const hasActiveCall = !!activeCallStr;

    const lastActivity = adminLastSeen 
      ? Math.max(Number(adminLastSeen), activeObj?.createdAt || 0) 
      : (activeObj?.createdAt || Date.now());
    const inactiveSeconds = (Date.now() - lastActivity) / 1000;

    if (inactiveSeconds > 180 && !hasActiveCall) { // 3 minutes, but not during calls
      await redis.set(`ghost:kill:${sessionId}`, "inactive", { ex: 10 });
      await redis.del("ghost:active");
      await redis.del(`ghost:timer:${sessionId}`);
      await redis.del(`ghost:replies:${sessionId}`);
      
      const botToken = process.env.TELEGRAM_BOT_TOKEN;
      const chatId = process.env.TELEGRAM_CHAT_ID;
      if (botToken && chatId) {
        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: `⏱ *Session closed* due to 3 minutes of admin inactivity.`,
            parse_mode: "Markdown",
          }),
        });
      }
      return Response.json({ killed: true, reason: "inactive", messages: [] });
    }

    // Status info
    const statusStr = await redis.get("ghost:status");
    let statusInfo = null;
    let statusMsgCount = 0;
    if (statusStr) {
      const status = typeof statusStr === "string" ? JSON.parse(statusStr) : statusStr;
      if (Date.now() > status.endsAt) {
        await redis.del("ghost:status");
      } else {
        statusInfo = { text: status.text, endsAt: status.endsAt };
        const countStr = await redis.get(`ghost:status_msg_count:${sessionId}`);
        statusMsgCount = countStr ? parseInt(String(countStr)) : 0;
      }
    }

    // Call info
    const callStr = await redis.get(`ghost:call:${sessionId}`);
    let callInfo = null;
    if (callStr) {
      callInfo = typeof callStr === "string" ? JSON.parse(callStr) : callStr;
    }

    return Response.json({
      killed: false,
      messages: msgs,
      timerInfo,
      adminLastSeen: adminLastSeen ? Number(adminLastSeen) : null,
      statusInfo,
      statusMsgCount,
      callInfo,
    });
  } catch (err) {
    console.error("Ghost poll error:", err);
    return new Response("Error", { status: 500 });
  }
}

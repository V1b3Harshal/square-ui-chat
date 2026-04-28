import { Redis } from "@upstash/redis";

export const runtime = "edge";

const redis = Redis.fromEnv();

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const sessionId = url.searchParams.get("sessionId");
    if (!sessionId) return new Response("Missing sessionId", { status: 400 });

    // Refresh heartbeat
    await redis.set(`ghost:heartbeat:${sessionId}`, "1", { ex: 30 });

    // Check active session
    const active = await redis.get("ghost:active");
    const activeId = (active as any)?.sessionId;

    // Refresh TTL while user is active (prevents 10-min expiry killing live sessions)
    if (activeId === sessionId && active) {
      await redis.set("ghost:active", JSON.stringify(active), { ex: 7200 }); // 2 hours rolling
    }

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
    if (msgs.length > 0) await redis.del(`ghost:replies:${sessionId}`);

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

    return Response.json({
      killed: false,
      messages: msgs,
      timerInfo,
      adminLastSeen: adminLastSeen ? Number(adminLastSeen) : null,
    });
  } catch (err) {
    console.error("Ghost poll error:", err);
    return new Response("Error", { status: 500 });
  }
}

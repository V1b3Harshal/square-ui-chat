import { Redis } from "@upstash/redis";

export const runtime = "edge";

const redis = Redis.fromEnv();

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const sessionId = url.searchParams.get("sessionId");

    if (!sessionId) {
      return new Response("Missing sessionId", { status: 400 });
    }

    // Update heartbeat so we know user is alive
    await redis.set(`ghost:heartbeat:${sessionId}`, "1", { ex: 12 });

    // ── Stale session cleanup: if active session has no heartbeat, kill it ──
    let activeSession = await redis.get("ghost:active");
    let activeId = (activeSession as any)?.sessionId;
    if (activeId && activeId !== sessionId) {
      const activeHb = await redis.get(`ghost:heartbeat:${activeId}`);
      if (!activeHb) {
        // Active user has been gone > 12s (heartbeat expired) — kill them
        await redis.set(`ghost:kill:${activeId}`, "1", { ex: 30 });
        await redis.del("ghost:active");
        await redis.del(`ghost:replies:${activeId}`);
        await redis.del(`ghost:timer:${activeId}`);
        await promoteNextInQueue();
        // Refresh active session after promotion
        activeSession = await redis.get("ghost:active");
        activeId = (activeSession as any)?.sessionId;
      }
    }

    // Re-check current active state
    if (!activeSession) {
      activeSession = await redis.get("ghost:active");
      activeId = (activeSession as any)?.sessionId;
    }

    // Check kill flag for active session
    if (activeId === sessionId) {
      const killed = await redis.get(`ghost:kill:${sessionId}`);
      if (killed) {
        await redis.del(`ghost:kill:${sessionId}`);
        await redis.del("ghost:active");
        // Promote next in queue
        await promoteNextInQueue();
        return Response.json({ killed: true, messages: [], queueStatus: null });
      }

      // Check timer expiry
      const timerStr = await redis.get(`ghost:timer:${sessionId}`);
      if (timerStr) {
        const timer = typeof timerStr === "string" ? JSON.parse(timerStr) : timerStr;
        if (Date.now() > timer.endsAt) {
          // Timer expired — kill session
          await redis.del(`ghost:timer:${sessionId}`);
          await redis.set(`ghost:kill:${sessionId}`, "1", { ex: 10 });
          await redis.del("ghost:active");
          await redis.del(`ghost:replies:${sessionId}`);
          await promoteNextInQueue();
          return Response.json({ killed: true, timerExpired: true, messages: [], queueStatus: null });
        }
      }

      // Mark messages as seen (update admin last-seen)
      const msgs = await redis.lrange(`ghost:replies:${sessionId}`, 0, -1);
      if (msgs.length > 0) {
        await redis.del(`ghost:replies:${sessionId}`);
        // Update seen timestamp
        await redis.set(`ghost:seen:${sessionId}`, Date.now(), { ex: 3600 });
      }

      // Get admin last-seen for online status
      const adminLastSeen = await redis.get("ghost:admin:lastseen");
      
      // Get timer info if active
      let timerInfo = null;
      if (timerStr) {
        const timer = typeof timerStr === "string" ? JSON.parse(timerStr) : timerStr;
        timerInfo = { endsAt: timer.endsAt };
      }

      return Response.json({
        killed: false,
        messages: msgs,
        queueStatus: null,
        adminLastSeen: adminLastSeen ? Number(adminLastSeen) : null,
        timerInfo,
        seenAt: null,
      });
    }

    // Session is in queue — check position
    const queue = await redis.lrange("ghost:queue", 0, -1);
    const queueItems = queue.map((q: any) => (typeof q === "string" ? JSON.parse(q) : q));
    const position = queueItems.findIndex((q: any) => q.sessionId === sessionId);

    if (position === -1) {
      // Not active, not in queue — killed
      return Response.json({ killed: true, messages: [], queueStatus: null });
    }

    // Return queue status (user is waiting)
    // Also drain any queued messages for this waiting session
    const waitingMsgs = await redis.lrange(`ghost:replies:${sessionId}`, 0, -1);
    if (waitingMsgs.length > 0) {
      await redis.del(`ghost:replies:${sessionId}`);
    }

    return Response.json({
      killed: false,
      messages: waitingMsgs,
      queueStatus: {
        position: position + 1,
        total: queueItems.length,
      },
      adminLastSeen: null,
      timerInfo: null,
    });
  } catch (error) {
    console.error("Ghost Poll Error:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}

async function promoteNextInQueue() {
  const next = await redis.lpop("ghost:queue") as any;
  if (next) {
    const nextSession = typeof next === "string" ? JSON.parse(next) : next;
    await redis.set("ghost:active", JSON.stringify(nextSession));

    // Deliver any buffered waiting messages first
    const waiting = await redis.lrange(`ghost:waiting:${nextSession.sessionId}`, 0, -1);
    if (waiting.length > 0) {
      for (const msg of waiting) {
        await redis.rpush(`ghost:replies:${nextSession.sessionId}`, msg);
      }
      await redis.del(`ghost:waiting:${nextSession.sessionId}`);
    }

    // Then send the promoted event
    await redis.rpush(`ghost:replies:${nextSession.sessionId}`, JSON.stringify({
      id: crypto.randomUUID(),
      type: "promoted",
      content: "",
      sender: "system",
      timestamp: Date.now()
    }));
    await redis.expire(`ghost:replies:${nextSession.sessionId}`, 600);
  }
}

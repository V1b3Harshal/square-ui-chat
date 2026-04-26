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

    // Check if session is still alive
    const session = await redis.get("ghost:active");
    if (!session || (session as any).sessionId !== sessionId) {
      return Response.json({ killed: true, messages: [] });
    }

    // Check kill flag
    const killed = await redis.get(`ghost:kill:${sessionId}`);
    if (killed) {
      await redis.del(`ghost:kill:${sessionId}`);
      await redis.del("ghost:active");
      return Response.json({ killed: true, messages: [] });
    }

    // Read new messages from Redis list
    const messages = await redis.lrange(`ghost:replies:${sessionId}`, 0, -1);
    
    // Clear the list after reading
    if (messages.length > 0) {
      await redis.del(`ghost:replies:${sessionId}`);
    }

    return Response.json({ killed: false, messages });
  } catch (error) {
    console.error("Ghost Poll Error:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}

import { pusherServer } from "@/lib/pusher";
import { Redis } from "@upstash/redis";

export const runtime = "edge";

const redis = Redis.fromEnv();

export async function POST(req: Request) {
  try {
    const data = await req.formData();
    const socketId = data.get("socket_id") as string;
    const channelName = data.get("channel_name") as string;

    if (!socketId || !channelName) {
      return new Response("Missing parameters", { status: 400 });
    }

    // Extract session ID from channel name (e.g., private-ghost-{sessionId})
    const sessionId = channelName.replace("private-ghost-", "");

    // Validate session in Redis
    const session = await redis.get(`ghost:active`);
    
    if (!session || (session as any).sessionId !== sessionId) {
      return new Response("Unauthorized", { status: 403 });
    }

    // Authenticate the user
    const authResponse = pusherServer.authorizeChannel(socketId, channelName);
    return new Response(JSON.stringify(authResponse), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  } catch (error) {
    console.error("Pusher Auth Error:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}

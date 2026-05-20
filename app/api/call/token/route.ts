import { generateLiveKitToken } from "@/lib/livekit-token";
import { redis } from "@/lib/redis";

export const runtime = "edge";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const room = url.searchParams.get("room");
    const username = url.searchParams.get("username");

    if (!room || !username) {
      return Response.json({ error: "Missing room or username parameter" }, { status: 400 });
    }

    // Security validation: retrieve and verify the sessionId
    let sessionId = url.searchParams.get("sessionId");
    
    // Fallback 1: Extract from the room name format (e.g. ghost_UUID_suffix)
    if (!sessionId && room.startsWith("ghost_")) {
      const parts = room.split("_");
      if (parts.length >= 2) {
        sessionId = parts[1];
      }
    }

    // Fallback 2: Retrieve from the active session
    if (!sessionId) {
      const active = await redis.get("ghost:active");
      if (active) {
        const activeObj = typeof active === "string" ? JSON.parse(active) : active;
        sessionId = activeObj?.sessionId;
      }
    }

    if (!sessionId) {
      return Response.json({ error: "No active chat session or missing sessionId" }, { status: 400 });
    }

    // Verify call session exists in Redis under ghost:call:{sessionId}
    const callStr = await redis.get(`ghost:call:${sessionId}`);
    if (!callStr) {
      return Response.json({ error: "No call session exists for this room" }, { status: 404 });
    }

    const callObj = typeof callStr === "string" ? JSON.parse(callStr) : callStr;
    if (callObj.roomName !== room) {
      return Response.json({ error: "Room name mismatch" }, { status: 403 });
    }

    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;

    if (!apiKey || !apiSecret) {
      console.error("[call-token] Missing LiveKit environment variables");
      return Response.json({ error: "LiveKit server credentials missing" }, { status: 500 });
    }

    // Generate LiveKit token
    const token = await generateLiveKitToken({
      apiKey,
      apiSecret,
      identity: username,
      roomName: room,
    });

    return Response.json({ token });
  } catch (err: any) {
    console.error("[call-token] Failed to generate token:", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

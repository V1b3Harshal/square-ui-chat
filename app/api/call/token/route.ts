import { generateLiveKitToken } from "@/lib/livekit-token";
import { supabaseAdmin } from "@/lib/supabase";

export const runtime = "edge";

// Helper to authenticate user from Bearer Token
async function authenticateUser(req: Request): Promise<{ id: string; username: string; role: string } | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.replace("Bearer ", "").trim();

  const { data: session, error } = await supabaseAdmin
    .from("user_sessions")
    .select("user_id, users(id, username, role)")
    .eq("session_token", token)
    .maybeSingle();

  if (error || !session) return null;
  const userData = session.users as any;
  return { id: userData.id, username: userData.username, role: userData.role };
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const roomName = url.searchParams.get("room");

    if (!roomName) {
      return Response.json({ error: "Missing room parameter" }, { status: 400 });
    }

    let user = await authenticateUser(req);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    // Handle Admin Shadow Mode
    const shadowUserHeader = req.headers.get("X-Shadow-As");
    if (shadowUserHeader && user.role === "admin") {
      const { data: targetUser } = await supabaseAdmin
        .from("users")
        .select("id, username, role")
        .eq("id", shadowUserHeader)
        .maybeSingle();
      if (targetUser) {
        user = targetUser;
      }
    }

    // Verify call signal exists and user is a participant
    const { data: callSignal, error: callError } = await supabaseAdmin
      .from("call_signals")
      .select("*")
      .eq("room_name", roomName)
      .maybeSingle();

    if (callError || !callSignal) {
      return Response.json({ error: "Call room not found" }, { status: 404 });
    }

    // Call must not be ended or declined
    if (callSignal.status === "ended" || callSignal.status === "declined") {
      return Response.json({ error: "Call session has ended" }, { status: 410 });
    }

    // User must be caller or receiver
    if (callSignal.caller_id !== user.id && callSignal.receiver_id !== user.id) {
      return Response.json({ error: "Forbidden: You are not authorized for this call room" }, { status: 403 });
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
      identity: user.username,
      roomName: roomName,
    });

    return Response.json({ token });
  } catch (err: any) {
    console.error("[call-token] Failed to generate token:", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

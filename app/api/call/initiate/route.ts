import { supabaseAdmin } from "@/lib/supabase";

export const runtime = "edge";

// Helper to authenticate user from Bearer Token
async function authenticateUser(req: Request): Promise<{ id: string; role: string } | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.replace("Bearer ", "").trim();

  const { data: session, error } = await supabaseAdmin
    .from("user_sessions")
    .select("user_id, users(id, role)")
    .eq("session_token", token)
    .maybeSingle();

  if (error || !session) return null;
  const userData = session.users as any;
  return { id: userData.id, role: userData.role };
}

// POST: Initiate a call
export async function POST(req: Request) {
  try {
    let user = await authenticateUser(req);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { conversationId, receiverId } = await req.json();

    if (!conversationId || !receiverId) {
      return Response.json({ error: "conversationId and receiverId are required" }, { status: 400 });
    }

    // Handle Admin Shadow Mode
    const shadowUserHeader = req.headers.get("X-Shadow-As");
    if (shadowUserHeader && user.role === "admin") {
      const { data: targetUser } = await supabaseAdmin
        .from("users")
        .select("id, role")
        .eq("id", shadowUserHeader)
        .maybeSingle();
      if (targetUser) {
        user = targetUser;
      }
    }

    // Verify conversation exists and user is participant
    const { data: isParticipant } = await supabaseAdmin
      .from("conversation_participants")
      .select("conversation_id")
      .eq("conversation_id", conversationId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!isParticipant) {
      return Response.json({ error: "Forbidden: You are not part of this conversation" }, { status: 403 });
    }

    // Generate unique LiveKit room name
    const roomName = `room-${crypto.randomUUID()}`;

    // Deactivate any previous ringing/active calls for this conversation to prevent duplicate ringing
    await supabaseAdmin
      .from("call_signals")
      .update({ status: "ended" })
      .eq("conversation_id", conversationId)
      .in("status", ["ringing", "answered"]);

    // Insert new call signal
    const { data: callSignal, error: insertError } = await supabaseAdmin
      .from("call_signals")
      .insert({
        conversation_id: conversationId,
        caller_id: user.id,
        receiver_id: receiverId,
        status: "ringing",
        room_name: roomName
      })
      .select("*")
      .single();

    if (insertError) {
      console.error("[call-initiate] Insert error:", insertError);
      return Response.json({ error: "Failed to initiate call" }, { status: 500 });
    }

    return Response.json(callSignal);
  } catch (err: any) {
    console.error("Call initiate error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

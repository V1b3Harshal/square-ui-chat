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
  return {
    id: userData.id,
    username: userData.username,
    role: userData.role
  };
}

export async function POST(req: Request) {
  try {
    let user = await authenticateUser(req);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { messageId, reaction } = await req.json();

    if (!messageId) {
      return Response.json({ error: "messageId is required" }, { status: 400 });
    }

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

    // Fetch the message to identify if the current user is the sender or receiver
    const { data: message, error: fError } = await supabaseAdmin
      .from("messages")
      .select("id, sender_id, conversation_id")
      .eq("id", messageId)
      .maybeSingle();

    if (fError || !message) {
      return Response.json({ error: "Message not found" }, { status: 404 });
    }

    // Verify user is a participant of this conversation
    const { data: isParticipant } = await supabaseAdmin
      .from("conversation_participants")
      .select("conversation_id")
      .eq("conversation_id", message.conversation_id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!isParticipant) {
      return Response.json({ error: "Forbidden: You are not a participant in this conversation" }, { status: 403 });
    }

    const isSender = message.sender_id === user.id;

    // Update the appropriate reaction column
    const updateData: Record<string, any> = {};
    if (isSender) {
      updateData.sender_reaction = reaction || null;
    } else {
      updateData.receiver_reaction = reaction || null;
    }

    const { data: updatedMsg, error: uError } = await supabaseAdmin
      .from("messages")
      .update(updateData)
      .eq("id", messageId)
      .select("*")
      .single();

    if (uError) {
      console.error("[post-reaction] Update error:", uError);
      return Response.json({ error: "Failed to save reaction" }, { status: 500 });
    }

    return Response.json(updatedMsg);
  } catch (err: any) {
    console.error("Post reaction error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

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

// POST: Pin a message in the conversation
export async function POST(req: Request) {
  try {
    const user = await authenticateUser(req);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { conversationId, messageId } = await req.json();
    if (!conversationId) return Response.json({ error: "conversationId is required" }, { status: 400 });
    if (!messageId) return Response.json({ error: "messageId is required" }, { status: 400 });

    // Verify current user is a participant
    const { data: participation } = await supabaseAdmin
      .from("conversation_participants")
      .select("user_id")
      .eq("conversation_id", conversationId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!participation) {
      return Response.json({ error: "Forbidden: Not a participant" }, { status: 403 });
    }

    // Update conversation record
    const { error: updateError } = await supabaseAdmin
      .from("conversations")
      .update({ pinned_message_id: messageId })
      .eq("id", conversationId);

    if (updateError) {
      console.error("Pin message error:", updateError);
      return Response.json({ error: "Failed to pin message" }, { status: 500 });
    }

    return Response.json({ success: true });
  } catch (err: any) {
    console.error("POST pin error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

// DELETE: Unpin the message in the conversation
export async function DELETE(req: Request) {
  try {
    const user = await authenticateUser(req);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const url = new URL(req.url);
    const conversationId = url.searchParams.get("conversationId");
    if (!conversationId) return Response.json({ error: "conversationId is required" }, { status: 400 });

    // Verify current user is a participant
    const { data: participation } = await supabaseAdmin
      .from("conversation_participants")
      .select("user_id")
      .eq("conversation_id", conversationId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!participation) {
      return Response.json({ error: "Forbidden: Not a participant" }, { status: 403 });
    }

    // Update conversation record
    const { error: updateError } = await supabaseAdmin
      .from("conversations")
      .update({ pinned_message_id: null })
      .eq("id", conversationId);

    if (updateError) {
      console.error("Unpin message error:", updateError);
      return Response.json({ error: "Failed to unpin message" }, { status: 500 });
    }

    return Response.json({ success: true });
  } catch (err: any) {
    console.error("DELETE unpin error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

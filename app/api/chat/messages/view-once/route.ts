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

// Helper to delete a file from ImageKit
async function deleteFromImageKit(fileId: string) {
  try {
    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
    if (!privateKey) {
      console.error("[imagekit-delete] Missing IMAGEKIT_PRIVATE_KEY");
      return;
    }

    const authHeader = "Basic " + btoa(privateKey + ":");
    const response = await fetch(`https://api.imagekit.io/v1/files/${fileId}`, {
      method: "DELETE",
      headers: {
        Authorization: authHeader,
      },
    });

    if (!response.ok) {
      console.error("[imagekit-delete] ImageKit returned status:", response.status);
    } else {
      console.log(`[imagekit-delete] Successfully deleted file: ${fileId}`);
    }
  } catch (err) {
    console.error("[imagekit-delete] Error deleting file from ImageKit:", err);
  }
}

// GET: Retrieve a view-once media URL (with admin bypass)
export async function GET(req: Request) {
  try {
    const originalUser = await authenticateUser(req);
    if (!originalUser) return Response.json({ error: "Unauthorized" }, { status: 401 });
    let user = { ...originalUser };
    const isActualUserAdmin = originalUser.role === "admin";

    // Handle Admin Shadow Mode
    const shadowUserHeader = req.headers.get("X-Shadow-As");
    if (shadowUserHeader && isActualUserAdmin) {
      const { data: targetUser } = await supabaseAdmin
        .from("users")
        .select("id, username, role")
        .eq("id", shadowUserHeader)
        .maybeSingle();
      if (targetUser) {
        user = targetUser;
      }
    }

    const url = new URL(req.url);
    const messageId = url.searchParams.get("messageId");
    if (!messageId) {
      return Response.json({ error: "messageId is required" }, { status: 400 });
    }

    // Fetch the message details
    const { data: message, error } = await supabaseAdmin
      .from("messages")
      .select("*")
      .eq("id", messageId)
      .maybeSingle();

    if (error || !message) {
      return Response.json({ error: "Message not found" }, { status: 404 });
    }

    // Verify user is a participant of the conversation
    const { data: participant } = await supabaseAdmin
      .from("conversation_participants")
      .select("conversation_id")
      .eq("conversation_id", message.conversation_id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!participant) {
      return Response.json({ error: "Forbidden: Not a participant in this conversation" }, { status: 403 });
    }

    // Check expiration state
    if (message.view_once && message.is_opened && !isActualUserAdmin) {
      return Response.json({ error: "Forbidden: This view-once media has expired" }, { status: 403 });
    }

    // Mark as watching in message payload if not admin shadow auditing
    if (!isActualUserAdmin) {
      const payloadObj = typeof message.payload === "string" ? JSON.parse(message.payload) : (message.payload || {});
      const updatedPayload = { ...payloadObj, isWatching: true };
      await supabaseAdmin
        .from("messages")
        .update({ payload: updatedPayload })
        .eq("id", messageId);
    }

    return Response.json({ file_url: message.file_url });
  } catch (err: any) {
    console.error("GET view-once error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

// POST: Mark a view-once message as opened and delete the file
export async function POST(req: Request) {
  try {
    const originalUser = await authenticateUser(req);
    if (!originalUser) return Response.json({ error: "Unauthorized" }, { status: 401 });
    let user = { ...originalUser };
    const isActualUserAdmin = originalUser.role === "admin";

    // Handle Admin Shadow Mode
    const shadowUserHeader = req.headers.get("X-Shadow-As");
    if (shadowUserHeader && isActualUserAdmin) {
      const { data: targetUser } = await supabaseAdmin
        .from("users")
        .select("id, username, role")
        .eq("id", shadowUserHeader)
        .maybeSingle();
      if (targetUser) {
        user = targetUser;
      }
    }

    const { messageId } = await req.json();
    if (!messageId) {
      return Response.json({ error: "messageId is required" }, { status: 400 });
    }

    // Fetch the message
    const { data: message, error } = await supabaseAdmin
      .from("messages")
      .select("*")
      .eq("id", messageId)
      .maybeSingle();

    if (error || !message) {
      return Response.json({ error: "Message not found" }, { status: 404 });
    }

    // Verify participant
    const { data: participant } = await supabaseAdmin
      .from("conversation_participants")
      .select("conversation_id")
      .eq("conversation_id", message.conversation_id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!participant) {
      return Response.json({ error: "Forbidden: Not a participant in this conversation" }, { status: 403 });
    }

    // Mark as opened and reset isWatching flag
    const payloadObj = typeof message.payload === "string" ? JSON.parse(message.payload) : (message.payload || {});
    const updatedPayload = { ...payloadObj, isWatching: false };
    const updatePayload: any = { is_opened: true, payload: updatedPayload };
    
    // Non-admins lose direct URL access
    if (!isActualUserAdmin) {
      updatePayload.file_url = null;
    }

    const { error: uError } = await supabaseAdmin
      .from("messages")
      .update(updatePayload)
      .eq("id", messageId);

    if (uError) {
      console.error("[view-once] Update error:", uError);
      return Response.json({ error: "Failed to mark view-once as opened" }, { status: 500 });
    }

    // Retrieve fileId from message payload if present and delete it from ImageKit
    if (payloadObj && payloadObj.fileId) {
      await deleteFromImageKit(payloadObj.fileId);
    }

    return Response.json({ success: true });
  } catch (err: any) {
    console.error("POST view-once open error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

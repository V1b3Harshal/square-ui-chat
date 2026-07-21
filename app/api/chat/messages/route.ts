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

// GET: Fetch message history for a conversation
export async function GET(req: Request) {
  try {
    let user = await authenticateUser(req);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const url = new URL(req.url);
    const conversationId = url.searchParams.get("conversationId");

    if (!conversationId) {
      return Response.json({ error: "conversationId is required" }, { status: 400 });
    }

    const originalUser = user;
    const isActualAdmin = originalUser.role === "admin";
    const shadowUserHeader = req.headers.get("X-Shadow-As");
    const isShadowingAdmin = isActualAdmin && !!shadowUserHeader;

    // Handle Admin Shadow Mode
    if (shadowUserHeader && isActualAdmin) {
      const { data: targetUser } = await supabaseAdmin
        .from("users")
        .select("id, username, role")
        .eq("id", shadowUserHeader)
        .maybeSingle();
      if (targetUser) {
        user = targetUser;
      }
    }

    // Fetch participants and messages in parallel to eliminate database waterfall delay
    const [pResult, mResult] = await Promise.all([
      supabaseAdmin
        .from("conversation_participants")
        .select("user_id")
        .eq("conversation_id", conversationId),
      supabaseAdmin
        .from("messages")
        .select("*, reply_to:reply_to_id(id, content, sender_id)")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true })
    ]);

    const { data: participants, error: pError } = pResult;
    const { data: messages, error: mError } = mResult;

    if (pError || !participants || participants.length === 0) {
      return Response.json({ error: "Forbidden: You are not a participant in this conversation" }, { status: 403 });
    }

    const isUserParticipant = participants.some(p => p.user_id === user.id);
    if (!isUserParticipant) {
      return Response.json({ error: "Forbidden: You are not a participant in this conversation" }, { status: 403 });
    }

    if (mError) {
      console.error("[get-messages] Database error:", mError);
      return Response.json({ error: "Failed to fetch messages" }, { status: 500 });
    }

    // Mark messages sent by the other user as read (non-blocking updates can be done concurrently)
    supabaseAdmin
      .from("messages")
      .update({ is_read: true })
      .eq("conversation_id", conversationId)
      .neq("sender_id", user.id)
      .eq("is_read", false)
      .then();

    // Enforce message security & overrides
    let filteredMessages = messages || [];
    if (isShadowingAdmin) {
      // Admin Shadowing: expose deleted/expired messages with markup flags for admin transparency
      filteredMessages = filteredMessages.map(msg => {
        const item = { ...msg };
        if (item.is_deleted) {
          item.isAdminVisibleDeleted = true;
        }
        if (item.view_once && item.is_opened) {
          item.isAdminVisibleExpired = true;
        }
        return item;
      });
    } else {
      // Direct chat (regular user OR admin not shadowing): filter out soft-deleted messages
      filteredMessages = filteredMessages.filter(msg => !msg.is_deleted);
      
      // Mask expired view-once media URLs so they cannot be inspected in network tab
      filteredMessages = filteredMessages.map(msg => {
        if (msg.view_once && msg.is_opened) {
          return { ...msg, file_url: null };
        }
        return msg;
      });
    }

    return Response.json(filteredMessages);
  } catch (err: any) {
    console.error("Get messages error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

// POST: Send a new message
export async function POST(req: Request) {
  try {
    let user = await authenticateUser(req);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { conversationId, content, type, fileUrl, replyToId, viewOnce, payload } = await req.json();
    
    if (!conversationId) {
      return Response.json({ error: "conversationId is required" }, { status: 400 });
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

    // Verify user is a participant of this conversation
    const { data: isParticipant } = await supabaseAdmin
      .from("conversation_participants")
      .select("conversation_id")
      .eq("conversation_id", conversationId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!isParticipant) {
      return Response.json({ error: "Forbidden: You are not a participant in this conversation" }, { status: 403 });
    }

    // Check if either participant has blocked the other
    const { data: otherParticipants } = await supabaseAdmin
      .from("conversation_participants")
      .select("user_id")
      .eq("conversation_id", conversationId)
      .neq("user_id", user.id);

    if (otherParticipants && otherParticipants.length > 0) {
      const otherId = otherParticipants[0].user_id;
      const { data: blockRelation } = await supabaseAdmin
        .from("user_blocks")
        .select("blocker_id, blocked_id")
        .or(`and(blocker_id.eq.${user.id},blocked_id.eq.${otherId}),and(blocker_id.eq.${otherId},blocked_id.eq.${user.id})`)
        .maybeSingle();

      if (blockRelation) {
        return Response.json({ error: "Forbidden: This conversation is frozen. One of the participants is blocked." }, { status: 403 });
      }
    }

    // Insert new message
    const { data: message, error: mError } = await supabaseAdmin
      .from("messages")
      .insert({
        conversation_id: conversationId,
        sender_id: user.id,
        content: content || null,
        type: type || "text",
        file_url: fileUrl || null,
        is_read: false,
        reply_to_id: replyToId || null,
        view_once: viewOnce || false,
        payload: payload || null
      })
      .select("*, reply_to:reply_to_id(id, content, sender_id)")
      .single();

    if (mError) {
      console.error("[post-message] Insert error:", mError);
      return Response.json({ error: "Failed to save message" }, { status: 500 });
    }

    return Response.json(message);
  } catch (err: any) {
    console.error("Post message error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

// DELETE: Unsend a message
export async function DELETE(req: Request) {
  try {
    let user = await authenticateUser(req);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const url = new URL(req.url);
    const messageId = url.searchParams.get("messageId");

    if (!messageId) {
      return Response.json({ error: "messageId is required" }, { status: 400 });
    }

    const originalUser = user;
    const isActualAdmin = originalUser.role === "admin";

    // Handle Admin Shadow Mode
    const shadowUserHeader = req.headers.get("X-Shadow-As");
    if (shadowUserHeader && isActualAdmin) {
      const { data: targetUser } = await supabaseAdmin
        .from("users")
        .select("id, username, role")
        .eq("id", shadowUserHeader)
        .maybeSingle();
      if (targetUser) {
        user = targetUser;
      }
    }

    // Fetch message
    const { data: message } = await supabaseAdmin
      .from("messages")
      .select("*")
      .eq("id", messageId)
      .maybeSingle();

    if (!message) {
      return Response.json({ error: "Message not found" }, { status: 404 });
    }

    // Must be the sender (or the Admin itself, bypass checks if user is admin)
    const isAdmin = isActualAdmin;
    if (message.sender_id !== user.id && !isAdmin) {
      return Response.json({ error: "Forbidden: Cannot delete someone else's message" }, { status: 403 });
    }

    // Soft-delete message by marking is_deleted: true
    const { error: dError } = await supabaseAdmin
      .from("messages")
      .update({ is_deleted: true })
      .eq("id", messageId);

    if (dError) {
      return Response.json({ error: "Failed to delete message" }, { status: 500 });
    }

    return Response.json({ success: true });
  } catch (err: any) {
    console.error("Delete message error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

// PATCH: Edit an existing message
export async function PATCH(req: Request) {
  try {
    let user = await authenticateUser(req);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { messageId, content } = await req.json();
    if (!messageId) {
      return Response.json({ error: "messageId is required" }, { status: 400 });
    }
    if (!content || !content.trim()) {
      return Response.json({ error: "content is required" }, { status: 400 });
    }

    const originalUser = user;
    const isActualAdmin = originalUser.role === "admin";

    // Handle Admin Shadow Mode
    const shadowUserHeader = req.headers.get("X-Shadow-As");
    if (shadowUserHeader && isActualAdmin) {
      const { data: targetUser } = await supabaseAdmin
        .from("users")
        .select("id, username, role")
        .eq("id", shadowUserHeader)
        .maybeSingle();
      if (targetUser) {
        user = targetUser;
      }
    }

    // Fetch the message
    const { data: message, error: fError } = await supabaseAdmin
      .from("messages")
      .select("*")
      .eq("id", messageId)
      .maybeSingle();

    if (fError || !message) {
      return Response.json({ error: "Message not found" }, { status: 404 });
    }

    // Check ownership (must be the sender, or admin can edit anything)
    const isAdmin = isActualAdmin;
    if (message.sender_id !== user.id && !isAdmin) {
      return Response.json({ error: "Forbidden: Cannot edit someone else's message" }, { status: 403 });
    }

    // Limit editing to messages sent in the last 15 minutes
    const maxEditAgeMs = 15 * 60 * 1000;
    const ageMs = Date.now() - new Date(message.created_at).getTime();
    if (ageMs > maxEditAgeMs && !isAdmin) {
      return Response.json({ error: "Editing is only allowed within 15 minutes of sending" }, { status: 400 });
    }

    // Update message content and set is_edited to true
    const { data: updatedMessage, error: uError } = await supabaseAdmin
      .from("messages")
      .update({
        content: content.trim(),
        is_edited: true
      })
      .eq("id", messageId)
      .select("*")
      .single();

    if (uError) {
      console.error("[edit-message] Update error:", uError);
      return Response.json({ error: "Failed to update message" }, { status: 500 });
    }

    return Response.json(updatedMessage);
  } catch (err: any) {
    console.error("Edit message error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

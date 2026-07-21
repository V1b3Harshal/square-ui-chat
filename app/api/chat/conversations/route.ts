import { supabaseAdmin } from "@/lib/supabase";

export const runtime = "edge";

// Helper to authenticate user from Bearer Token
async function authenticateUser(req: Request): Promise<{ id: string; username: string; role: string; name: string } | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.replace("Bearer ", "").trim();

  const { data: session, error } = await supabaseAdmin
    .from("user_sessions")
    .select("user_id, users(id, username, role, name)")
    .eq("session_token", token)
    .maybeSingle();

  if (error || !session) return null;
  
  const userData = session.users as any;
  return {
    id: userData.id,
    username: userData.username,
    role: userData.role,
    name: userData.name
  };
}

interface PrivacySettings {
  forwardProfileVisibility: boolean;
  dmSearch: "everyone" | "contacts_only" | "nobody";
  pfpVisibility: "everyone" | "contacts_only" | "nobody";
  bioVisibility: "everyone" | "contacts_only" | "nobody";
  disappearingDefault: "off" | "view_once";
}

const DEFAULT_PRIVACY: PrivacySettings = {
  forwardProfileVisibility: true,
  dmSearch: "everyone",
  pfpVisibility: "everyone",
  bioVisibility: "everyone",
  disappearingDefault: "off"
};

function parseBioSettings(rawBio: string | null): { bio: string | null; settings: PrivacySettings } {
  if (!rawBio) return { bio: null, settings: DEFAULT_PRIVACY };
  const parts = rawBio.split("|||privacy:");
  if (parts.length < 2) return { bio: rawBio, settings: DEFAULT_PRIVACY };
  try {
    const parsed = JSON.parse(parts[1]);
    return {
      bio: parts[0] || null,
      settings: { ...DEFAULT_PRIVACY, ...parsed }
    };
  } catch {
    return { bio: rawBio, settings: DEFAULT_PRIVACY };
  }
}

async function filterUserPrivacy(targetUser: any, currentUserId: string) {
  if (!targetUser) return null;
  
  if (targetUser.id === currentUserId) {
    const parsed = parseBioSettings(targetUser.bio);
    return {
      id: targetUser.id,
      username: targetUser.username,
      name: targetUser.name,
      pfp_url: targetUser.pfp_url || null,
      pfpUrl: targetUser.pfp_url || null,
      bio: parsed.bio,
      role: targetUser.role,
      privacySettings: parsed.settings
    };
  }

  const parsed = parseBioSettings(targetUser.bio);
  const settings = parsed.settings;

  // Check if currentUserId is in targetUser's contacts
  const { data: contactCheck } = await supabaseAdmin
    .from("contacts")
    .select("user_id")
    .eq("user_id", targetUser.id)
    .eq("contact_id", currentUserId)
    .maybeSingle();

  const isContact = !!contactCheck;

  // Filter properties
  let pfpUrl = targetUser.pfp_url || null;
  let bio = parsed.bio;

  if (settings.pfpVisibility === "nobody" || (settings.pfpVisibility === "contacts_only" && !isContact)) {
    pfpUrl = null;
  }
  if (settings.bioVisibility === "nobody" || (settings.bioVisibility === "contacts_only" && !isContact)) {
    bio = "Private profile";
  }

  return {
    id: targetUser.id,
    username: targetUser.username,
    name: targetUser.name,
    pfp_url: pfpUrl,
    pfpUrl: pfpUrl,
    bio: bio,
    role: targetUser.role,
    privacySettings: settings
  };
}

// GET: List all active conversations for a user
export async function GET(req: Request) {
  try {
    let user = await authenticateUser(req);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    // Handle Admin Shadow Mode
    const shadowUserHeader = req.headers.get("X-Shadow-As");
    if (shadowUserHeader && user.role === "admin") {
      const { data: targetUser } = await supabaseAdmin
        .from("users")
        .select("id, username, role, name")
        .eq("id", shadowUserHeader)
        .maybeSingle();
      if (targetUser) {
        user = targetUser;
      }
    }

    const url = new URL(req.url);
    const conversationIdParam = url.searchParams.get("conversationId");

    if (conversationIdParam) {
      // Fetch details for single conversation
      const { data: conv, error: cError } = await supabaseAdmin
        .from("conversations")
        .select(`
          id,
          created_at,
          pinned_message_id,
          conversation_participants!inner(
            user_id,
            users(id, username, name, pfp_url, bio)
          )
        `)
        .eq("id", conversationIdParam)
        .maybeSingle();

      if (cError || !conv) {
        return Response.json({ error: "Conversation not found" }, { status: 404 });
      }

      const isParticipant = conv.conversation_participants.some((p: any) => p.user_id === user.id);
      if (!isParticipant) {
        return Response.json({ error: "Forbidden" }, { status: 403 });
      }

      const otherParticipant = conv.conversation_participants.find((p: any) => p.user_id !== user.id);
      const recipientUserRaw = otherParticipant ? otherParticipant.users : null;
      const recipientUser = recipientUserRaw ? await filterUserPrivacy(recipientUserRaw, user.id) : null;

      return Response.json({
        id: conv.id,
        createdAt: conv.created_at,
        pinnedMessageId: conv.pinned_message_id,
        recipient: recipientUser
      });
    }

    // Fetch conversation IDs where the user is a participant
    const { data: participantRecords, error: pError } = await supabaseAdmin
      .from("conversation_participants")
      .select("conversation_id")
      .eq("user_id", user.id);

    if (pError || !participantRecords) {
      console.error("[get-conversations] Participants error:", pError);
      return Response.json({ error: "Failed to fetch conversations" }, { status: 500 });
    }

    const conversationIds = participantRecords.map(r => r.conversation_id);

    if (conversationIds.length === 0) {
      return Response.json([]);
    }

    // Fetch user blocks for the current user to return block states instantly
    const { data: blocks } = await supabaseAdmin
      .from("user_blocks")
      .select("blocker_id, blocked_id")
      .or(`blocker_id.eq.${user.id},blocked_id.eq.${user.id}`);

    const blockedIds = blocks?.filter(b => b.blocker_id === user.id).map(b => b.blocked_id) || [];
    const blockerIds = blocks?.filter(b => b.blocked_id === user.id).map(b => b.blocker_id) || [];

    // Fetch contacts for the user to return contact states instantly
    const { data: contactsList } = await supabaseAdmin
      .from("contacts")
      .select("contact_id")
      .eq("user_id", user.id);

    const contactIds = contactsList?.map(c => c.contact_id) || [];

    // Fetch conversations, their participants (excluding the current user), and their last message
    const { data: conversations, error: cError } = await supabaseAdmin
      .from("conversations")
      .select(`
        id,
        created_at,
        pinned_message_id,
        conversation_participants!inner(
          user_id,
          users(id, username, name, pfp_url, bio)
        )
      `)
      .in("id", conversationIds);

    if (cError || !conversations) {
      console.error("[get-conversations] Conversations error:", cError);
      return Response.json({ error: "Failed to fetch conversations details" }, { status: 500 });
    }

    // Format list with participant details and fetch unread message count + last message
    const list = await Promise.all(conversations.map(async (c: any) => {
      // Find the other user (1-on-1 participant)
      const otherParticipant = c.conversation_participants.find((p: any) => p.user_id !== user.id);
      const recipientUserRaw = otherParticipant ? otherParticipant.users : null;
      const recipientUser = recipientUserRaw ? await filterUserPrivacy(recipientUserRaw, user.id) : null;
      const recipientId = recipientUser?.id;

      const isBlocked = recipientId ? blockedIds.includes(recipientId) : false;
      const isBlockedByRecipient = recipientId ? blockerIds.includes(recipientId) : false;
      const isContact = recipientId ? contactIds.includes(recipientId) : false;

      // Fetch last message
      const { data: lastMsg } = await supabaseAdmin
        .from("messages")
        .select("*")
        .eq("conversation_id", c.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      // Fetch last received message (sent by the other user)
      const { data: lastReceivedMsg } = await supabaseAdmin
        .from("messages")
        .select("*")
        .eq("conversation_id", c.id)
        .neq("sender_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      // Fetch unread count for current user
      const { count: unreadCount } = await supabaseAdmin
        .from("messages")
        .select("*", { count: "exact", head: true })
        .eq("conversation_id", c.id)
        .eq("is_read", false)
        .neq("sender_id", user.id);

      return {
        id: c.id,
        createdAt: c.created_at,
        recipient: recipientUser,
        pinnedMessageId: c.pinned_message_id,
        lastMessage: lastMsg || null,
        lastReceivedMessage: lastReceivedMsg || null,
        unreadCount: unreadCount || 0,
        isBlocked,
        isBlockedByRecipient,
        isContact
      };
    }));

    // Sort by last message time descending
    list.sort((a, b) => {
      const timeA = a.lastMessage ? new Date(a.lastMessage.created_at).getTime() : new Date(a.createdAt).getTime();
      const timeB = b.lastMessage ? new Date(b.lastMessage.created_at).getTime() : new Date(b.createdAt).getTime();
      return timeB - timeA;
    });

    return Response.json(list);
  } catch (err: any) {
    console.error("Get conversations error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

// POST: Get or Create a 1-on-1 conversation with another user
export async function POST(req: Request) {
  try {
    let user = await authenticateUser(req);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { recipientId } = await req.json();
    if (!recipientId) return Response.json({ error: "recipientId is required" }, { status: 400 });

    // Handle Admin Shadow Mode
    const shadowUserHeader = req.headers.get("X-Shadow-As");
    if (shadowUserHeader && user.role === "admin") {
      const { data: targetUser } = await supabaseAdmin
        .from("users")
        .select("id, username, role, name")
        .eq("id", shadowUserHeader)
        .maybeSingle();
      if (targetUser) {
        user = targetUser;
      }
    }

    if (user.id === recipientId) {
      return Response.json({ error: "Cannot start a chat with yourself" }, { status: 400 });
    }

    // Step 1: Check if an active 1-on-1 conversation already exists between User A and User B
    const { data: existingParticipants, error: findError } = await supabaseAdmin
      .from("conversation_participants")
      .select("conversation_id");

    if (findError) {
      return Response.json({ error: "Database error checking conversations" }, { status: 500 });
    }

    // We fetch conversations where User A is a participant
    const { data: userConversations } = await supabaseAdmin
      .from("conversation_participants")
      .select("conversation_id")
      .eq("user_id", user.id);

    const userConvIds = userConversations?.map(c => c.conversation_id) || [];

    if (userConvIds.length > 0) {
      // Find if any of these conversations also contain User B (recipientId)
      const { data: commonConv } = await supabaseAdmin
        .from("conversation_participants")
        .select("conversation_id")
        .in("conversation_id", userConvIds)
        .eq("user_id", recipientId)
        .maybeSingle();

      if (commonConv) {
        // Return existing conversation ID
        return Response.json({ conversationId: commonConv.conversation_id });
      }
    }

    // Step 2: Create new conversation
    const { data: newConv, error: createConvError } = await supabaseAdmin
      .from("conversations")
      .insert({})
      .select("*")
      .single();

    if (createConvError) {
      return Response.json({ error: "Failed to create conversation" }, { status: 500 });
    }

    // Step 3: Insert participants
    const { error: insertParticipantsError } = await supabaseAdmin
      .from("conversation_participants")
      .insert([
        { conversation_id: newConv.id, user_id: user.id },
        { conversation_id: newConv.id, user_id: recipientId }
      ]);

    if (insertParticipantsError) {
      return Response.json({ error: "Failed to bind conversation participants" }, { status: 500 });
    }

    return Response.json({ conversationId: newConv.id });
  } catch (err: any) {
    console.error("Create conversation error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

// DELETE: Delete or Clear a conversation
export async function DELETE(req: Request) {
  try {
    let user = await authenticateUser(req);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const url = new URL(req.url);
    const conversationId = url.searchParams.get("conversationId");
    const clearOnly = url.searchParams.get("clearOnly") === "true";
    const deleteForBoth = url.searchParams.get("deleteForBoth") === "true";

    if (!conversationId) {
      return Response.json({ error: "conversationId is required" }, { status: 400 });
    }

    // Handle Admin Shadow Mode
    const shadowUserHeader = req.headers.get("X-Shadow-As");
    if (shadowUserHeader && user.role === "admin") {
      const { data: targetUser } = await supabaseAdmin
        .from("users")
        .select("id, username, role, name")
        .eq("id", shadowUserHeader)
        .maybeSingle();
      if (targetUser) {
        user = targetUser;
      }
    }

    // Verify current user is a participant
    const { data: participation, error: partError } = await supabaseAdmin
      .from("conversation_participants")
      .select("*")
      .eq("conversation_id", conversationId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (partError || !participation) {
      return Response.json({ error: "Forbidden: You are not a participant in this conversation" }, { status: 403 });
    }

    if (clearOnly) {
      // Clear Chat: Soft-delete all messages in the conversation
      const { error: clearError } = await supabaseAdmin
        .from("messages")
        .update({ is_deleted: true })
        .eq("conversation_id", conversationId);

      if (clearError) {
        console.error("[delete-conversation] Clear error:", clearError);
        return Response.json({ error: "Failed to clear messages" }, { status: 500 });
      }

      return Response.json({ success: true, cleared: true });
    }

    if (deleteForBoth) {
      // Delete Chat for Both: Soft-delete all messages in the conversation to keep history audited
      const { error: deleteError } = await supabaseAdmin
        .from("messages")
        .update({ is_deleted: true })
        .eq("conversation_id", conversationId);

      if (deleteError) {
        console.error("[delete-conversation] Delete both error:", deleteError);
        return Response.json({ error: "Failed to delete conversation for both" }, { status: 500 });
      }

      return Response.json({ success: true, deletedBoth: true });
    } else {
      // Delete Chat for Me: Remove current user from participants list
      const { error: leaveError } = await supabaseAdmin
        .from("conversation_participants")
        .delete()
        .eq("conversation_id", conversationId)
        .eq("user_id", user.id);

      if (leaveError) {
        console.error("[delete-conversation] Delete for me error:", leaveError);
        return Response.json({ error: "Failed to delete conversation for me" }, { status: 500 });
      }

      // Cleanup: if no participants left, delete conversation entirely
      const { data: remaining } = await supabaseAdmin
        .from("conversation_participants")
        .select("user_id")
        .eq("conversation_id", conversationId);

      if (!remaining || remaining.length === 0) {
        await supabaseAdmin
          .from("conversations")
          .delete()
          .eq("id", conversationId);
      }

      return Response.json({ success: true, deletedForMe: true });
    }
  } catch (err: any) {
    console.error("Delete conversation API error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

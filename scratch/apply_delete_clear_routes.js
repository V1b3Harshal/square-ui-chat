const fs = require('fs');
const path = require('path');

const routePath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\app\\api\\chat\\conversations\\route.ts';
let content = fs.readFileSync(routePath, 'utf8').replace(/\r\n/g, '\n');

// Append the DELETE export to the bottom of the file
const deleteMethodCode = `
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
      // Clear Chat: Delete all messages in the conversation
      const { error: clearError } = await supabaseAdmin
        .from("messages")
        .delete()
        .eq("conversation_id", conversationId);

      if (clearError) {
        console.error("[delete-conversation] Clear error:", clearError);
        return Response.json({ error: "Failed to clear messages" }, { status: 500 });
      }

      return Response.json({ success: true, cleared: true });
    }

    if (deleteForBoth) {
      // Delete Chat for Both: Delete the conversation row entirely (cascades automatically)
      const { error: deleteError } = await supabaseAdmin
        .from("conversations")
        .delete()
        .eq("id", conversationId);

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
`;

if (!content.includes('export async function DELETE(')) {
  fs.writeFileSync(routePath, (content + deleteMethodCode).replace(/\n/g, '\r\n'), 'utf8');
  console.log("DELETE method appended to /api/chat/conversations/route.ts successfully!");
} else {
  console.log("DELETE method already exists in route file.");
}

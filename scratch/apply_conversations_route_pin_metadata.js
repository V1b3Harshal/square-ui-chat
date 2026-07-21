const fs = require('fs');
const path = require('path');

const routePath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\app\\api\\chat\\conversations\\route.ts';
let content = fs.readFileSync(routePath, 'utf8').replace(/\r\n/g, '\n');

// 1. Update GET method to support conversationId parameter query and select pinned_message_id
const targetGetStart = `// GET: List all active conversations for a user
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
    }`;

const replacementGetStart = `// GET: List all active conversations for a user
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
        .select(\`
          id,
          created_at,
          pinned_message_id,
          conversation_participants!inner(
            user_id,
            users(id, username, name, pfp_url, bio)
          )
        \`)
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
      const recipientUser = otherParticipant ? otherParticipant.users : null;

      return Response.json({
        id: conv.id,
        createdAt: conv.created_at,
        pinnedMessageId: conv.pinned_message_id,
        recipient: recipientUser
      });
    }`;

content = content.replace(targetGetStart, replacementGetStart);

// 2. Select pinned_message_id in the general conversations list fetch
const targetSelect = `    // Fetch conversations, their participants (excluding the current user), and their last message
    const { data: conversations, error: cError } = await supabaseAdmin
      .from("conversations")
      .select(\`
        id,
        created_at,
        conversation_participants!inner(
          user_id,
          users(id, username, name, pfp_url, bio)
        )
      \`)
      .in("id", conversationIds);`;

const replacementSelect = `    // Fetch conversations, their participants (excluding the current user), and their last message
    const { data: conversations, error: cError } = await supabaseAdmin
      .from("conversations")
      .select(\`
        id,
        created_at,
        pinned_message_id,
        conversation_participants!inner(
          user_id,
          users(id, username, name, pfp_url, bio)
        )
      \`)
      .in("id", conversationIds);`;

content = content.replace(targetSelect, replacementSelect);

// 3. Return pinnedMessageId in the formatted list item
const targetListItem = `      return {
        id: c.id,
        createdAt: c.created_at,
        recipient: recipientUser,
        lastMessage: lastMsg || null,
        unreadCount: unreadCount || 0
      };`;

const replacementListItem = `      return {
        id: c.id,
        createdAt: c.created_at,
        recipient: recipientUser,
        pinnedMessageId: c.pinned_message_id,
        lastMessage: lastMsg || null,
        unreadCount: unreadCount || 0
      };`;

content = content.replace(targetListItem, replacementListItem);

fs.writeFileSync(routePath, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Conversations route updated with pinned_message_id support successfully!");

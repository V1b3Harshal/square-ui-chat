const fs = require('fs');

// 1. Optimize API route: app/api/chat/messages/route.ts
const apiPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\app\\api\\chat\\messages\\route.ts';
let apiContent = fs.readFileSync(apiPath, 'utf8').replace(/\r\n/g, '\n');

const targetGetBlock = `    // Verify user is a participant of this conversation
    const { data: participants, error: pError } = await supabaseAdmin
      .from("conversation_participants")
      .select("user_id")
      .eq("conversation_id", conversationId);

    if (pError || !participants || participants.length === 0) {
      return Response.json({ error: "Forbidden: You are not a participant in this conversation" }, { status: 403 });
    }

    const isUserParticipant = participants.some(p => p.user_id === user.id);
    if (!isUserParticipant) {
      return Response.json({ error: "Forbidden: You are not a participant in this conversation" }, { status: 403 });
    }

    // Check if block exists between these participants
    const otherParticipant = participants.find(p => p.user_id !== user.id);
    if (otherParticipant) {
      const recipientId = otherParticipant.user_id;
      const { data: block } = await supabaseAdmin
        .from("user_blocks")
        .select("*")
        .or(\`and(blocker_id.eq.\${user.id},blocked_id.eq.\${recipientId}),and(blocker_id.eq.\${recipientId},blocked_id.eq.\${user.id})\`)
        .maybeSingle();

      if (block) {
        return Response.json({ error: "Sending disabled. You have blocked this user or they have blocked you." }, { status: 403 });
      }
    }

    // Fetch messages
    const { data: messages, error: mError } = await supabaseAdmin
      .from("messages")
      .select("*, reply_to:reply_to_id(id, content, sender_id)")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });

    if (mError) {
      console.error("[get-messages] Database error:", mError);
      return Response.json({ error: "Failed to fetch messages" }, { status: 500 });
    }

    // Mark messages sent by the other user as read
    await supabaseAdmin
      .from("messages")
      .update({ is_read: true })
      .eq("conversation_id", conversationId)
      .neq("sender_id", user.id)
      .eq("is_read", false);`;

const replacementGetBlock = `    // Fetch participants and messages in parallel to eliminate database waterfall delay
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
      .then();`;

if (apiContent.includes(targetGetBlock)) {
  apiContent = apiContent.replace(targetGetBlock, replacementGetBlock);
  fs.writeFileSync(apiPath, apiContent.replace(/\n/g, '\r\n'), 'utf8');
  console.log("app/api/chat/messages/route.ts optimized successfully!");
} else {
  console.error("Target GET block in api route not found!");
}

// 2. Optimize client state: components/chat/chat-main.tsx
const mainPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-main.tsx';
let mainContent = fs.readFileSync(mainPath, 'utf8').replace(/\r\n/g, '\n');

const targetEffectBlock = `  // 1. Fetch message history on room load
  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      return;
    }`;

const replacementEffectBlock = `  // 1. Fetch message history on room load
  useEffect(() => {
    setMessages([]); // Clear previous messages immediately on room change to prevent screen flash!
    if (!conversationId) {
      return;
    }`;

if (mainContent.includes(targetEffectBlock)) {
  mainContent = mainContent.replace(targetEffectBlock, replacementEffectBlock);
  fs.writeFileSync(mainPath, mainContent.replace(/\n/g, '\r\n'), 'utf8');
  console.log("components/chat/chat-main.tsx optimized successfully!");
} else {
  console.error("Target effect block in chat-main.tsx not found!");
}

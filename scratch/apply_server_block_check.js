const fs = require('fs');
const path = require('path');

const routePath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\app\\api\\chat\\messages\\route.ts';
let content = fs.readFileSync(routePath, 'utf8').replace(/\r\n/g, '\n');

const targetCheck = `    // Verify user is a participant of this conversation
    const { data: isParticipant } = await supabaseAdmin
      .from("conversation_participants")
      .select("conversation_id")
      .eq("conversation_id", conversationId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!isParticipant) {
      return Response.json({ error: "Forbidden: You are not a participant in this conversation" }, { status: 403 });
    }`;

const replacementCheck = `    // Verify user is a participant of this conversation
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
    }`;

if (content.includes(targetCheck)) {
  content = content.replace(targetCheck, replacementCheck);
  fs.writeFileSync(routePath, content.replace(/\n/g, '\r\n'), 'utf8');
  console.log("Server message block check applied successfully!");
} else {
  console.error("Target participant verification check not found!");
}

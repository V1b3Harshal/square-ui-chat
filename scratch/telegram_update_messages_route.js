const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/app/api/chat/messages/route.ts';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Update the GET handler
const targetGet = `    // Mark messages sent by the other user as read (non-blocking updates can be done concurrently)
    supabaseAdmin
      .from("messages")
      .update({ is_read: true })
      .eq("conversation_id", conversationId)
      .neq("sender_id", user.id)
      .eq("is_read", false)
      .then();

    return Response.json(messages);`;

const replacementGet = `    // Mark messages sent by the other user as read (non-blocking updates can be done concurrently)
    supabaseAdmin
      .from("messages")
      .update({ is_read: true })
      .eq("conversation_id", conversationId)
      .neq("sender_id", user.id)
      .eq("is_read", false)
      .then();

    // Enforce message security & overrides
    let filteredMessages = messages || [];
    if (!isActualUserAdmin) {
      // Regular User: filter out soft-deleted messages
      filteredMessages = filteredMessages.filter(msg => !msg.is_deleted);
      
      // Mask expired view-once media URLs so they cannot be inspected in network tab
      filteredMessages = filteredMessages.map(msg => {
        if (msg.view_once && msg.is_opened) {
          return { ...msg, file_url: null };
        }
        return msg;
      });
    } else {
      // Admin: expose deleted/expired messages with markup flags for admin transparency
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
    }

    return Response.json(filteredMessages);`;

if (content.includes(targetGet)) {
  content = content.replace(targetGet, replacementGet);
  console.log("GET handler security filters applied!");
} else {
  console.error("Target GET handler block not found!");
}

// 2. We need to track `isActualUserAdmin` in the GET handler parameters.
// Let's find:
const targetGetPreamble = `    // Fetch participants and messages in parallel to eliminate database waterfall delay`;
const replacementGetPreamble = `    const isActualUserAdmin = user.role === "admin";

    // Fetch participants and messages in parallel to eliminate database waterfall delay`;

if (content.includes(targetGetPreamble)) {
  content = content.replace(targetGetPreamble, replacementGetPreamble);
  console.log("GET handler isActualUserAdmin track added!");
} else {
  console.error("Target GET preamble not found!");
}

// 3. Update the POST handler to support view_once and payload columns
const targetPostJson = `    const { conversationId, content, type, fileUrl, replyToId } = await req.json();`;
const replacementPostJson = `    const { conversationId, content, type, fileUrl, replyToId, viewOnce, payload } = await req.json();`;

if (content.includes(targetPostJson)) {
  content = content.replace(targetPostJson, replacementPostJson);
  console.log("POST request body variables updated!");
} else {
  console.error("Target POST json block not found!");
}

const targetPostInsert = `    // Insert new message
    const { data: message, error: mError } = await supabaseAdmin
      .from("messages")
      .insert({
        conversation_id: conversationId,
        sender_id: user.id,
        content: content || null,
        type: type || "text",
        file_url: fileUrl || null,
        is_read: false,
        reply_to_id: replyToId || null
      })`;

const replacementPostInsert = `    // Insert new message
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
      })`;

if (content.includes(targetPostInsert)) {
  content = content.replace(targetPostInsert, replacementPostInsert);
  console.log("POST insert columns updated!");
} else {
  console.error("Target POST insert block not found!");
}

// 4. Update the DELETE handler to perform soft-deletions
const targetDeleteOp = `    // Delete message
    const { error: dError } = await supabaseAdmin
      .from("messages")
      .delete()
      .eq("id", messageId);`;

const replacementDeleteOp = `    // Soft-delete message by marking is_deleted: true
    const { error: dError } = await supabaseAdmin
      .from("messages")
      .update({ is_deleted: true })
      .eq("id", messageId);`;

if (content.includes(targetDeleteOp)) {
  content = content.replace(targetDeleteOp, replacementDeleteOp);
  console.log("DELETE soft-delete transition completed!");
} else {
  console.error("Target DELETE block not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Messages route file update complete!");

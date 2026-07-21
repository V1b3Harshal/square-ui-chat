const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/app/api/chat/messages/route.ts';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Update GET: Admin Shadow detection & message mapping/filtering
const targetGetAuth = `    // Handle Admin Shadow Mode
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

    const isActualUserAdmin = user.role === "admin";`;

const replacementGetAuth = `    const originalUser = user;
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
    }`;

if (content.includes(targetGetAuth)) {
  content = content.replace(targetGetAuth, replacementGetAuth);
  console.log("GET authentication and shadowing block updated!");
} else {
  console.error("targetGetAuth not found!");
}

const targetGetFilter = `    // Enforce message security & overrides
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
    }`;

const replacementGetFilter = `    // Enforce message security & overrides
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
    }`;

if (content.includes(targetGetFilter)) {
  content = content.replace(targetGetFilter, replacementGetFilter);
  console.log("GET message filtering security logic updated!");
} else {
  console.error("targetGetFilter not found!");
}

// 2. Update DELETE: Admin Shadow detection & permissions check
const targetDeleteAuth = `    // Handle Admin Shadow Mode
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
    const isAdmin = (user.role === "admin");`;

const replacementDeleteAuth = `    const originalUser = user;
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
    const isAdmin = isActualAdmin;`;

if (content.includes(targetDeleteAuth)) {
  content = content.replace(targetDeleteAuth, replacementDeleteAuth);
  console.log("DELETE authentication and shadowing block updated!");
} else {
  console.error("targetDeleteAuth not found!");
}

// 3. Update PATCH: Admin Shadow detection & permissions check
const targetPatchAuth = `    // Handle Admin Shadow Mode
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
    const isAdmin = (user.role === "admin");`;

const replacementPatchAuth = `    const originalUser = user;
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
    const isAdmin = isActualAdmin;`;

if (content.includes(targetPatchAuth)) {
  content = content.replace(targetPatchAuth, replacementPatchAuth);
  console.log("PATCH authentication and shadowing block updated!");
} else {
  console.error("targetPatchAuth not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Deleted message logic update complete!");

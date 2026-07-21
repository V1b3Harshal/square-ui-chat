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

  const isForwardHidden = !settings.forwardProfileVisibility && !isContact;

  // Filter properties
  let name = isForwardHidden ? "Hidden Profile" : targetUser.name;
  let username = isForwardHidden ? "hidden" : targetUser.username;
  let pfpUrl = isForwardHidden ? null : targetUser.pfp_url || null;
  let bio = isForwardHidden ? "This profile is private." : parsed.bio;

  if (!isForwardHidden) {
    if (settings.pfpVisibility === "nobody" || (settings.pfpVisibility === "contacts_only" && !isContact)) {
      pfpUrl = null;
    }
    if (settings.bioVisibility === "nobody" || (settings.bioVisibility === "contacts_only" && !isContact)) {
      bio = "Private profile";
    }
  }

  return {
    id: targetUser.id,
    username: username,
    name: name,
    pfp_url: pfpUrl,
    pfpUrl: pfpUrl,
    bio: bio,
    role: targetUser.role,
    privacySettings: settings,
    isForwardHidden
  };
}

// GET: Retrieve user's contact list OR search for a user by username OR get single contact details
export async function GET(req: Request) {
  try {
    let user = await authenticateUser(req);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const url = new URL(req.url);
    const search = url.searchParams.get("search");
    const contactId = url.searchParams.get("contactId");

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

    // Case A: Load single contact/user details
    if (contactId) {
      const { data: targetUser, error: uError } = await supabaseAdmin
        .from("users")
        .select("id, username, name, pfp_url, bio, role")
        .eq("id", contactId)
        .maybeSingle();

      if (uError || !targetUser) {
        return Response.json({ error: "User not found" }, { status: 404 });
      }

      const filtered = await filterUserPrivacy(targetUser, user.id);
      return Response.json(filtered);
    }

    // Case B: User is performing a search for a new contact by username or name
    if (search) {
      const cleanSearch = search.trim().toLowerCase().replace(/^@/, "");
      
      const { data: searchResults, error: sError } = await supabaseAdmin
        .from("users")
        .select("id, username, name, pfp_url, bio, role")
        .neq("id", user.id) // Cannot add yourself
        .neq("username", "admin") // Cannot search for raw admin
        .or(`username.ilike.${cleanSearch}%,name.ilike.%${cleanSearch}%`)
        .limit(15);

      if (sError) {
        return Response.json({ error: "Search failed" }, { status: 500 });
      }

      // Filter search results server-side based on privacy settings
      const filteredResults = [];
      for (const resUser of searchResults) {
        const parsed = parseBioSettings(resUser.bio);
        const settings = parsed.settings;
        
        // If DM / Search searcher is not contact and settings block it:
        if (settings.dmSearch === "nobody") continue;
        
        // Check if user is in resUser's contacts
        const { data: contactCheck } = await supabaseAdmin
          .from("contacts")
          .select("user_id")
          .eq("user_id", resUser.id)
          .eq("contact_id", user.id)
          .maybeSingle();
        const isContact = !!contactCheck;

        if (settings.dmSearch === "contacts_only" && !isContact) {
          continue; // Block search
        }

        const filtered = await filterUserPrivacy(resUser, user.id);
        filteredResults.push(filtered);
      }

      return Response.json(filteredResults);
    }

    // Case C: List all active contacts of this user
    const { data: contactRecords, error: cError } = await supabaseAdmin
      .from("contacts")
      .select("contact_id, users!contacts_contact_id_fkey(id, username, name, pfp_url, bio, role)")
      .eq("user_id", user.id);

    if (cError) {
      console.error("[contacts] Get error:", cError);
      return Response.json({ error: "Failed to load contacts" }, { status: 500 });
    }

    const rawContacts = contactRecords.map((r: any) => r.users).filter(Boolean);
    const filteredContacts = await Promise.all(
      rawContacts.map((c: any) => filterUserPrivacy(c, user.id))
    );

    return Response.json(filteredContacts);
  } catch (err: any) {
    console.error("Contacts API error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

// POST: Add a new contact
export async function POST(req: Request) {
  try {
    let user = await authenticateUser(req);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { contactId, username } = await req.json();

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

    let finalContactId = contactId;

    // If username is provided, resolve it to a user ID first
    if (username) {
      const cleanUsername = username.trim().toLowerCase().replace(/^@/, "");
      const { data: contactUser } = await supabaseAdmin
        .from("users")
        .select("id")
        .eq("username", cleanUsername)
        .maybeSingle();

      if (!contactUser) {
        return Response.json({ error: "User not found" }, { status: 404 });
      }
      finalContactId = contactUser.id;
    }

    if (!finalContactId) {
      return Response.json({ error: "contactId or username is required" }, { status: 400 });
    }

    if (user.id === finalContactId) {
      return Response.json({ error: "Cannot add yourself to contacts" }, { status: 400 });
    }

    // Insert relationship
    const { error: insertError } = await supabaseAdmin
      .from("contacts")
      .insert({
        user_id: user.id,
        contact_id: finalContactId
      });

    if (insertError) {
      // If code is 23505, they are already contacts (unique key violation)
      if ((insertError as any).code === "23505") {
        return Response.json({ success: true, message: "User is already in your contacts" });
      }
      console.error("[contacts] Insert error:", insertError);
      return Response.json({ error: "Failed to add contact" }, { status: 500 });
    }

    return Response.json({ success: true });
  } catch (err: any) {
    console.error("Add contact error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

// DELETE: Remove a contact
export async function DELETE(req: Request) {
  try {
    let user = await authenticateUser(req);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const url = new URL(req.url);
    const contactId = url.searchParams.get("contactId");

    if (!contactId) {
      return Response.json({ error: "contactId is required" }, { status: 400 });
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

    // Delete contact entry
    const { error: dError } = await supabaseAdmin
      .from("contacts")
      .delete()
      .eq("user_id", user.id)
      .eq("contact_id", contactId);

    if (dError) {
      return Response.json({ error: "Failed to remove contact" }, { status: 500 });
    }

    return Response.json({ success: true });
  } catch (err: any) {
    console.error("Remove contact error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

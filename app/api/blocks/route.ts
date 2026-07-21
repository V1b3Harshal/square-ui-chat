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

// GET: List blocked and blocker IDs for the current user
export async function GET(req: Request) {
  try {
    let user = await authenticateUser(req);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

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

    // 1. Users current user has blocked
    const { data: blockedList } = await supabaseAdmin
      .from("user_blocks")
      .select("blocked_id")
      .eq("blocker_id", user.id);

    // 2. Users who have blocked current user
    const { data: blockerList } = await supabaseAdmin
      .from("user_blocks")
      .select("blocker_id")
      .eq("blocked_id", user.id);

    const blockedIds = blockedList?.map(r => r.blocked_id) || [];
    const blockerIds = blockerList?.map(r => r.blocker_id) || [];

    let blockedUsers: any[] = [];
    if (blockedIds.length > 0) {
      const { data: usersData } = await supabaseAdmin
        .from("users")
        .select("id, username, name, pfp_url, bio")
        .in("id", blockedIds);
      blockedUsers = usersData || [];
    }

    return Response.json({ blockedIds, blockerIds, blockedUsers });
  } catch (err: any) {
    console.error("GET blocks error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

// POST: Toggle block/unblock on a target user
export async function POST(req: Request) {
  try {
    let user = await authenticateUser(req);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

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

    const { targetId } = await req.json();
    if (!targetId) return Response.json({ error: "targetId is required" }, { status: 400 });

    if (user.id === targetId) {
      return Response.json({ error: "Cannot block yourself" }, { status: 400 });
    }

    // Check if relationship exists
    const { data: existing } = await supabaseAdmin
      .from("user_blocks")
      .select("*")
      .eq("blocker_id", user.id)
      .eq("blocked_id", targetId)
      .maybeSingle();

    if (existing) {
      // Unblock
      const { error } = await supabaseAdmin
        .from("user_blocks")
        .delete()
        .eq("blocker_id", user.id)
        .eq("blocked_id", targetId);

      if (error) throw error;
      return Response.json({ blocked: false });
    } else {
      // Block
      const { error } = await supabaseAdmin
        .from("user_blocks")
        .insert({
          blocker_id: user.id,
          blocked_id: targetId
        });

      if (error) throw error;
      return Response.json({ blocked: true });
    }
  } catch (err: any) {
    console.error("POST block toggle error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

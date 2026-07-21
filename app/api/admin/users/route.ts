import { supabaseAdmin } from "@/lib/supabase";

export const runtime = "edge";

// Helper to authenticate user from Bearer Token and verify Admin role
async function verifyAdmin(req: Request): Promise<boolean> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) return false;
  const token = authHeader.replace("Bearer ", "").trim();

  const { data: session, error } = await supabaseAdmin
    .from("user_sessions")
    .select("user_id, users(role)")
    .eq("session_token", token)
    .maybeSingle();

  if (error || !session) return false;
  
  const userData = session.users as any;
  return userData.role === "admin";
}

// GET: List all users in the system (Admin only)
export async function GET(req: Request) {
  try {
    const isAdmin = await verifyAdmin(req);
    if (!isAdmin) return Response.json({ error: "Unauthorized" }, { status: 401 });

    // Fetch all users except the admin itself
    const { data: users, error } = await supabaseAdmin
      .from("users")
      .select("id, username, name, pfp_url, bio, age, role, created_at")
      .neq("username", "admin")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[admin-users] Get error:", error);
      return Response.json({ error: "Failed to load users" }, { status: 500 });
    }

    return Response.json(users);
  } catch (err: any) {
    console.error("Admin users API error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

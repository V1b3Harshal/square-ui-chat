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

// POST: Update user profile and privacy settings
export async function POST(req: Request) {
  try {
    const user = await authenticateUser(req);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { name, bio, pfpUrl } = await req.json();

    if (!name || name.trim().length < 2) {
      return Response.json({ error: "Display name must be at least 2 characters" }, { status: 400 });
    }

    const { data: updatedUser, error: updateError } = await supabaseAdmin
      .from("users")
      .update({
        name: name.trim(),
        bio: bio !== undefined ? bio : null,
        pfp_url: pfpUrl !== undefined ? pfpUrl : null
      })
      .eq("id", user.id)
      .select("id, username, name, pfp_url, bio, role")
      .single();

    if (updateError) {
      console.error("[profile] Update error:", updateError);
      return Response.json({ error: "Failed to update profile settings" }, { status: 500 });
    }

    return Response.json({
      success: true,
      user: {
        id: updatedUser.id,
        username: updatedUser.username,
        name: updatedUser.name,
        pfpUrl: updatedUser.pfp_url,
        bio: updatedUser.bio,
        role: updatedUser.role
      }
    });
  } catch (err: any) {
    console.error("Profile API error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

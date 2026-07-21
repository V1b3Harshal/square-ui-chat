import { supabaseAdmin } from "@/lib/supabase";

export const runtime = "edge";

// Helper to authenticate user from Bearer Token
async function authenticateUser(req: Request): Promise<{ id: string; role: string } | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.replace("Bearer ", "").trim();

  const { data: session, error } = await supabaseAdmin
    .from("user_sessions")
    .select("user_id, users(id, role)")
    .eq("session_token", token)
    .maybeSingle();

  if (error || !session) return null;
  const userData = session.users as any;
  return { id: userData.id, role: userData.role };
}

// POST: Respond to an incoming call (accept, decline, or hangup)
export async function POST(req: Request) {
  try {
    let user = await authenticateUser(req);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { callId, action } = await req.json();

    if (!callId || !action) {
      return Response.json({ error: "callId and action are required" }, { status: 400 });
    }

    // Handle Admin Shadow Mode
    const shadowUserHeader = req.headers.get("X-Shadow-As");
    if (shadowUserHeader && user.role === "admin") {
      const { data: targetUser } = await supabaseAdmin
        .from("users")
        .select("id, role")
        .eq("id", shadowUserHeader)
        .maybeSingle();
      if (targetUser) {
        user = targetUser;
      }
    }

    // Fetch call signal
    const { data: callSignal, error: fetchError } = await supabaseAdmin
      .from("call_signals")
      .select("*")
      .eq("id", callId)
      .maybeSingle();

    if (fetchError || !callSignal) {
      return Response.json({ error: "Call not found" }, { status: 404 });
    }

    // Security check: must be participant
    if (callSignal.caller_id !== user.id && callSignal.receiver_id !== user.id) {
      return Response.json({ error: "Forbidden: You are not part of this call" }, { status: 403 });
    }

    let status = "ended";
    if (action === "accept") {
      // Receiver accepts the call
      if (callSignal.receiver_id !== user.id) {
        return Response.json({ error: "Only the receiver can accept a call" }, { status: 400 });
      }
      status = "answered";
    } else if (action === "decline") {
      // Receiver declines the call
      if (callSignal.receiver_id !== user.id) {
        return Response.json({ error: "Only the receiver can decline a call" }, { status: 400 });
      }
      status = "declined";
    } else if (action === "hangup") {
      // Either caller or receiver hangs up
      status = "ended";
    } else {
      return Response.json({ error: "Invalid action" }, { status: 400 });
    }

    // Update call signal status
    const { data: updatedCall, error: updateError } = await supabaseAdmin
      .from("call_signals")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", callId)
      .select("*")
      .single();

    if (updateError) {
      console.error("[call-respond] Update error:", updateError);
      return Response.json({ error: "Failed to update call status" }, { status: 500 });
    }

    return Response.json(updatedCall);
  } catch (err: any) {
    console.error("Call respond error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}

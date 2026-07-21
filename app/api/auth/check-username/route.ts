import { supabaseAdmin } from "@/lib/supabase";
import { isValidUsername, generateUsernameSuggestions } from "@/lib/mnemonic";

export const runtime = "edge";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const rawUsername = url.searchParams.get("username") || "";
    
    // Clean username format (strip leading '@' if user typed it)
    let username = rawUsername.trim().toLowerCase();
    if (username.startsWith("@")) {
      username = username.slice(1);
    }

    if (!username) {
      return Response.json({ available: false, error: "Username cannot be empty" }, { status: 400 });
    }

    // 1. Enforce minimum length of 3
    if (username.length < 3) {
      return Response.json({ 
        available: false, 
        error: "Username must be at least 3 characters long",
        suggestions: generateUsernameSuggestions(username)
      });
    }

    // 2. Validate characters (letters and underscores only)
    if (!isValidUsername(username)) {
      return Response.json({
        available: false,
        error: "Username can only contain alphabetic letters and underscores (_)",
        suggestions: generateUsernameSuggestions(username)
      });
    }

    // 3. Block reserved handles
    if (username === "admin") {
      return Response.json({
        available: false,
        error: "This username is reserved and unavailable",
        suggestions: generateUsernameSuggestions(username)
      });
    }

    // 4. Query database to check availability
    const { data: existingUser, error } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("username", username)
      .maybeSingle();

    if (error) {
      console.error("[check-username] Supabase error:", error);
      return Response.json({ error: "Database query failed" }, { status: 500 });
    }

    if (existingUser) {
      return Response.json({
        available: false,
        error: "Username is already taken",
        suggestions: generateUsernameSuggestions(username)
      });
    }

    // Available!
    return Response.json({
      available: true,
      username
    });
  } catch (error: any) {
    console.error("Check username endpoint error:", error);
    return Response.json({ error: error.message || "Failed to validate username" }, { status: 500 });
  }
}

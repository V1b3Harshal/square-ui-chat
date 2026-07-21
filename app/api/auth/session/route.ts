import { supabaseAdmin } from "@/lib/supabase";
import { generateMnemonic, hashMnemonic, isValidUsername } from "@/lib/mnemonic";

export const runtime = "edge";

// Turnstile verification utility
async function verifyTurnstile(token: string): Promise<boolean> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY;
  // Always skip verification in local development mode or if secretKey is not configured
  if (process.env.NODE_ENV === "development" || !secretKey) {
    return true;
  }
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        secret: secretKey,
        response: token,
      }),
    });
    const data = await res.json();
    return !!data.success;
  } catch (err) {
    console.error("[turnstile] Verification error:", err);
    return false;
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    console.log("[session POST] Received request body:", body);
    const { action, mnemonic, username, name, age, bio, pfpUrl, turnstileToken, adminPassphrase } = body;

    // ── ADMIN LOGIN ──
    if (action === "admin-login") {
      const serverAdminPass = process.env.ADMIN_PASSPHRASE;
      console.log("[admin-login] Received passphrase:", adminPassphrase, "Server passphrase:", serverAdminPass);
      if (!serverAdminPass) {
        return Response.json({ error: "Admin access not configured on server" }, { status: 500 });
      }

      if (adminPassphrase !== serverAdminPass) {
        console.warn("[admin-login] Passphrase mismatch! Expected:", serverAdminPass, "Got:", adminPassphrase);
        return Response.json({ error: "Invalid admin passphrase" }, { status: 401 });
      }

      // Ensure the Admin user exists in the database
      const adminMnemonicHash = await hashMnemonic(serverAdminPass);
      
      let { data: adminUser, error: findError } = await supabaseAdmin
        .from("users")
        .select("*")
        .eq("username", "admin")
        .maybeSingle();

      if (!adminUser) {
        const { data: newUser, error: createError } = await supabaseAdmin
          .from("users")
          .insert({
            mnemonic_hash: adminMnemonicHash,
            username: "admin",
            name: "Admin",
            role: "admin",
            bio: "Global Chat Administrator"
          })
          .select("*")
          .single();

        if (createError) {
          console.error("[admin-login] Create error:", createError);
          return Response.json({ error: "Failed to initialize Admin record" }, { status: 500 });
        }
        adminUser = newUser;
      }

      // Generate session token (WhatsApp rule: delete old sessions for admin)
      const sessionToken = crypto.randomUUID();
      await supabaseAdmin.from("user_sessions").delete().eq("user_id", adminUser.id);
      
      const { error: sessionError } = await supabaseAdmin
        .from("user_sessions")
        .insert({
          user_id: adminUser.id,
          session_token: sessionToken
        });

      if (sessionError) {
        return Response.json({ error: "Failed to establish admin session" }, { status: 500 });
      }

      return Response.json({
        success: true,
        sessionToken,
        user: {
          id: adminUser.id,
          username: adminUser.username,
          name: adminUser.name,
          role: adminUser.role,
          pfpUrl: adminUser.pfp_url,
          bio: adminUser.bio
        }
      });
    }

    // ── USER SIGNUP ──
    if (action === "signup") {
      // 1. Verify Cloudflare Turnstile token
      const isHuman = await verifyTurnstile(turnstileToken);
      if (!isHuman) {
        return Response.json({ error: "Anti-bot verification failed. Please try again." }, { status: 400 });
      }

      // 2. Validate input fields
      const cleanUsername = (username || "").trim().toLowerCase().replace(/^@/, "");
      const cleanName = (name || "").trim();

      if (!cleanName || cleanName.length < 2) {
        return Response.json({ error: "Display name must be at least 2 characters" }, { status: 400 });
      }

      if (!cleanUsername || cleanUsername.length < 3 || !isValidUsername(cleanUsername)) {
        return Response.json({ error: "Username must be at least 3 characters and contain letters/underscores only" }, { status: 400 });
      }

      if (cleanUsername === "admin") {
        return Response.json({ error: "This username is reserved" }, { status: 400 });
      }

      // Check if username is taken
      const { data: duplicateUser } = await supabaseAdmin
        .from("users")
        .select("id")
        .eq("username", cleanUsername)
        .maybeSingle();

      if (duplicateUser) {
        return Response.json({ error: "Username is already taken" }, { status: 400 });
      }

      // 3. Generate mnemonic
      const rawMnemonic = generateMnemonic();
      const hashed = await hashMnemonic(rawMnemonic);

      // 4. Create user
      const { data: newUser, error: userError } = await supabaseAdmin
        .from("users")
        .insert({
          mnemonic_hash: hashed,
          username: cleanUsername,
          name: cleanName,
          age: age ? parseInt(age) : null,
          bio: bio || "Hey there! I am using GhostChat.",
          pfp_url: pfpUrl || null,
          role: "user"
        })
        .select("*")
        .single();

      if (userError) {
        console.error("[signup] Create user error:", userError);
        return Response.json({ error: "Failed to create user account" }, { status: 500 });
      }

      // 5. Generate session token
      const sessionToken = crypto.randomUUID();
      await supabaseAdmin.from("user_sessions").insert({
        user_id: newUser.id,
        session_token: sessionToken
      });

      return Response.json({
        success: true,
        sessionToken,
        mnemonic: rawMnemonic,
        user: {
          id: newUser.id,
          username: newUser.username,
          name: newUser.name,
          role: newUser.role,
          pfpUrl: newUser.pfp_url,
          bio: newUser.bio,
          age: newUser.age
        }
      });
    }

    // ── USER LOGIN (via Mnemonic) ──
    if (action === "login") {
      if (!mnemonic) {
        return Response.json({ error: "Mnemonic phrase is required to login" }, { status: 400 });
      }

      const hashed = await hashMnemonic(mnemonic);
      
      const { data: user, error: findError } = await supabaseAdmin
        .from("users")
        .select("*")
        .eq("mnemonic_hash", hashed)
        .maybeSingle();

      if (findError) {
        return Response.json({ error: "Database query error" }, { status: 500 });
      }

      if (!user) {
        return Response.json({ error: "Invalid mnemonic passphrase. No account found." }, { status: 401 });
      }

      // Generate new session token (WhatsApp rule: deletes all previous logins)
      const sessionToken = crypto.randomUUID();
      await supabaseAdmin.from("user_sessions").delete().eq("user_id", user.id);
      
      const { error: sessionError } = await supabaseAdmin
        .from("user_sessions")
        .insert({
          user_id: user.id,
          session_token: sessionToken
        });

      if (sessionError) {
        return Response.json({ error: "Failed to establish login session" }, { status: 500 });
      }

      return Response.json({
        success: true,
        sessionToken,
        user: {
          id: user.id,
          username: user.username,
          name: user.name,
          role: user.role,
          pfpUrl: user.pfp_url,
          bio: user.bio,
          age: user.age
        }
      });
    }

    return Response.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    console.error("Session Auth error:", error);
    return Response.json({ error: error.message || "Failed to process auth request" }, { status: 500 });
  }
}

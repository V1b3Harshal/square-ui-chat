import { Redis } from "@upstash/redis";

export const runtime = 'edge';

const redis = Redis.fromEnv();
const GHOST_CODE = process.env.GHOST_CODE || "";
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "";
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || "";

export async function POST(req: Request) {
  try {
    const { code } = await req.json();
    
    // Get client IP
    const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "unknown-ip";
    
    const rateLimitKey = `ratelimit:${ip}`;
    
    // Rate limit check
    const attempts = await redis.get<number>(rateLimitKey) || 0;
    if (attempts >= 3) {
      return new Response(JSON.stringify({ error: "Too many attempts" }), { 
        status: 429,
        headers: { "Content-Type": "application/json" }
      });
    }

    // Code validation
    if (code.toLowerCase() !== GHOST_CODE.toLowerCase()) {
      // Increment attempts, set TTL to 5 minutes (300 seconds) if it's the first attempt
      if (attempts === 0) {
        await redis.set(rateLimitKey, 1, { ex: 300 });
      } else {
        await redis.incr(rateLimitKey);
      }
      
      return new Response(JSON.stringify({ error: "Invalid code" }), { 
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    // Session check (ensure single active session)
    const existingSession = await redis.get("ghost:active");
    if (existingSession) {
      return new Response(JSON.stringify({ error: "Invalid code" }), { // Masked error
        status: 409,
        headers: { "Content-Type": "application/json" }
      });
    }

    // Create session
    const sessionId = crypto.randomUUID();
    const sessionData = {
      sessionId,
      createdAt: new Date().toISOString()
    };
    
    await redis.set("ghost:active", sessionData, { ex: 600 }); // 10 min TTL

    // Notify Telegram
    if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
      await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHAT_ID,
          text: `🚨 *Ghost Mode Activated*\nSession: \`${sessionId}\`\nTime: ${new Date().toISOString()}`,
          parse_mode: "Markdown"
        })
      });
    }

    return new Response(JSON.stringify({ sessionId }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });

  } catch (error) {
    console.error("Activation Error:", error);
    return new Response(JSON.stringify({ error: "Internal Server Error" }), { 
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}

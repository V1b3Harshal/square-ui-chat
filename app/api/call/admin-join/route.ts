import { NextResponse } from "next/server";
import { redis } from "@/lib/redis";

export const runtime = "edge";

async function sendTelegramMsg(token: string, chatId: string, text: string) {
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "Markdown",
      }),
    });
  } catch (err) {
    console.error("Telegram notify failed:", err);
  }
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const room = url.searchParams.get("room");
    const sessionId = url.searchParams.get("sessionId");

    if (!room || !sessionId) {
      return new Response("Missing room or sessionId parameters", { status: 400 });
    }

    // Set the call status in Redis to active since the Admin has answered the call
    const callKey = `ghost:call:${sessionId}`;
    const callStr = await redis.get(callKey);
    if (callStr) {
      const callObj = typeof callStr === "string" ? JSON.parse(callStr) : callStr;
      if (callObj.status === "ringing") {
        callObj.status = "active";
        callObj.answeredAt = Date.now();
        await redis.set(callKey, JSON.stringify(callObj), { ex: 600 }); // 10 min TTL

        // Notify Telegram that the admin is connected
        const botToken = process.env.TELEGRAM_BOT_TOKEN;
        const chatId = process.env.TELEGRAM_CHAT_ID;
        if (botToken && chatId) {
          await sendTelegramMsg(botToken, chatId, `🟢 *Call Connected!*\nAdmin has answered and joined the call.`);
        }
      }
    }

    // Determine target redirect URL
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || url.origin;
    const redirectUrl = new URL(`/call/${room}`, appUrl);
    redirectUrl.searchParams.set("sessionId", sessionId);
    redirectUrl.searchParams.set("role", "admin");

    return NextResponse.redirect(redirectUrl.toString());
  } catch (err) {
    console.error("[admin-join] Redirect error:", err);
    return new Response("Internal Server Error", { status: 500 });
  }
}

import { NextResponse } from "next/server";

export const runtime = "edge";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const room = url.searchParams.get("room");
    const sessionId = url.searchParams.get("sessionId");

    if (!room || !sessionId) {
      return new Response("Missing room or sessionId parameters", { status: 400 });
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

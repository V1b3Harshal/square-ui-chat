export const runtime = "edge";

export async function GET() {
  try {
    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
    if (!privateKey) {
      console.error("[imagekit-auth] Missing IMAGEKIT_PRIVATE_KEY env variable");
      return Response.json({ error: "Storage authentication not configured on server" }, { status: 500 });
    }

    const token = crypto.randomUUID();
    // Expiration timestamp: 30 minutes from now (in seconds)
    const expire = Math.floor(Date.now() / 1000) + 30 * 60;

    // Generate HMAC-SHA1 signature using native Web Crypto API
    const keyData = new TextEncoder().encode(privateKey);
    const key = await crypto.subtle.importKey(
      "raw",
      keyData,
      { name: "HMAC", hash: "SHA-1" },
      false,
      ["sign"]
    );

    const messageData = new TextEncoder().encode(token + expire);
    const signatureBuffer = await crypto.subtle.sign("HMAC", key, messageData);
    
    const signature = Array.from(new Uint8Array(signatureBuffer))
      .map(b => b.toString(16).padStart(2, "0"))
      .join("");

    return Response.json({
      token,
      expire,
      signature
    });
  } catch (error: any) {
    console.error("ImageKit auth error:", error);
    return Response.json({ error: error.message || "Failed to generate authorization signature" }, { status: 500 });
  }
}

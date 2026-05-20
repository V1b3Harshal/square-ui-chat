function base64url(buf: ArrayBuffer | Uint8Array): string {
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

async function signHS256(data: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return base64url(signature);
}

export async function generateLiveKitToken({
  apiKey,
  apiSecret,
  identity,
  roomName,
  canPublish = true,
  canSubscribe = true,
}: {
  apiKey: string;
  apiSecret: string;
  identity: string;
  roomName: string;
  canPublish?: boolean;
  canSubscribe?: boolean;
}) {
  const header = {
    alg: "HS256",
    typ: "JWT",
  };

  const now = Math.floor(Date.now() / 1000);
  const exp = now + 4 * 60 * 60; // 4 hours expiration

  const payload = {
    iss: apiKey,
    sub: identity,
    nbf: now - 5,
    exp: exp,
    video: {
      room: roomName,
      roomJoin: true,
      canPublish: canPublish,
      canSubscribe: canSubscribe,
    },
  };

  const enc = new TextEncoder();
  const encodedHeader = base64url(enc.encode(JSON.stringify(header)));
  const encodedPayload = base64url(enc.encode(JSON.stringify(payload)));

  const tokenData = `${encodedHeader}.${encodedPayload}`;
  const signature = await signHS256(tokenData, apiSecret);

  return `${tokenData}.${signature}`;
}

import { redis } from "@/lib/redis";

export const runtime = "edge";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const fileId = url.searchParams.get("fileId");

  if (!fileId) {
    return new Response("Missing fileId", { status: 400 });
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) {
    return new Response("Bot token not configured", { status: 500 });
  }

  try {
    // Check cache first
    let filePath = await redis.get<string>(`ghost:file_path:${fileId}`);

    if (!filePath) {
      // Get file path from Telegram
      const fileRes = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${fileId}`);
      if (!fileRes.ok) {
        return new Response("Failed to get file details from Telegram", { status: 502 });
      }
      const fileData = await fileRes.json();
      if (!fileData.ok || !fileData.result?.file_path) {
        return new Response("Sticker file details not found in Telegram response", { status: 404 });
      }
      filePath = fileData.result.file_path;
      // Cache for 7 days
      await redis.set(`ghost:file_path:${fileId}`, filePath, { ex: 604800 });
    }

    if (!filePath) {
      return new Response("Sticker path could not be resolved", { status: 404 });
    }

    // Fetch the actual file
    const fileUrl = `https://api.telegram.org/file/bot${botToken}/${filePath}`;
    const upstream = await fetch(fileUrl);
    if (!upstream.ok) {
      return new Response("Failed to fetch image from Telegram storage", { status: 502 });
    }

    const contentType = filePath.endsWith(".webm") 
      ? "video/webm" 
      : filePath.endsWith(".tgs") 
        ? "application/json" 
        : "image/webp";

    const headers = new Headers({
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=604800, immutable",
      "Access-Control-Allow-Origin": "*",
    });

    return new Response(upstream.body, { status: 200, headers });
  } catch (err) {
    console.error("Sticker image proxy error:", err);
    return new Response("Proxy error", { status: 500 });
  }
}

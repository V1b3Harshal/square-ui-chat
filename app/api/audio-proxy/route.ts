export const runtime = "edge";

/**
 * Server-side proxy for Telegram file URLs.
 * Browser can't fetch api.telegram.org directly (CORS), so we proxy it here.
 * Usage: /api/audio-proxy?url=<encoded-telegram-file-url>
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const fileUrl = url.searchParams.get("url");

  if (!fileUrl || !fileUrl.startsWith("https://api.telegram.org/file/")) {
    return new Response("Invalid URL", { status: 400 });
  }

  try {
    const upstream = await fetch(fileUrl);
    if (!upstream.ok) {
      return new Response("Upstream fetch failed", { status: 502 });
    }

    const contentType = upstream.headers.get("Content-Type") || "audio/ogg";
    const headers = new Headers({
      "Content-Type": contentType,
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
    });

    return new Response(upstream.body, { status: 200, headers });
  } catch {
    return new Response("Proxy error", { status: 500 });
  }
}

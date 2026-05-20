import { redis } from "@/lib/redis";

export const runtime = "edge";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) {
    return new Response("Bot token not configured", { status: 500 });
  }

  try {
    // 1. Fetch favorite stickers
    const favsJson = await redis.get<string>("ghost:favorite_stickers");
    let favStickers = [];
    if (favsJson) {
      try {
        favStickers = typeof favsJson === "string" ? JSON.parse(favsJson) : favsJson;
      } catch {}
    }

    const sets = [];
    // Always insert the Favorites pack as the first tab
    sets.push({
      name: "favorites",
      title: "⭐ Favorites",
      is_video: false,
      is_animated: false,
      stickers: favStickers,
    });

    // 2. Load custom registered packs from Redis
    const packsJson = await redis.get<string>("ghost:sticker_packs");
    let packs: string[] = [];
    if (packsJson) {
      try {
        packs = typeof packsJson === "string" ? JSON.parse(packsJson) : packsJson;
      } catch {}
    }

    for (const packName of packs) {
      // Check cache first
      const cached = await redis.get<string>(`ghost:stickerset_v2:${packName}`);
      if (cached) {
        try {
          sets.push(typeof cached === "string" ? JSON.parse(cached) : cached);
          continue;
        } catch {
          // ignore cache parsing errors and re-fetch
        }
      }

      // Fetch from Telegram
      const res = await fetch(`https://api.telegram.org/bot${botToken}/getStickerSet?name=${packName}`);
      if (!res.ok) {
        continue; // skip if pack doesn't exist or error
      }
      const data = await res.json();
      if (data.ok && data.result) {
        const result = data.result;
        // Map stickers to a simpler structure
        const mappedSet = {
          name: result.name,
          title: result.title,
          is_video: result.is_video || false,
          is_animated: result.is_animated || false,
          stickers: result.stickers.slice(0, 32).map((s: any) => {
            let thumbId = s.file_id;
            if (s.is_animated && s.thumbnail) {
              thumbId = s.thumbnail.file_id;
            }
            return {
              file_id: s.file_id,
              emoji: s.emoji || "",
              is_video: s.is_video || false,
              is_animated: s.is_animated || false,
              imageUrl: `/api/sticker-image?fileId=${thumbId}${s.is_video ? "&ext=.webm" : ""}`,
              rawUrl: `/api/sticker-image?fileId=${s.file_id}${s.is_video ? "&ext=.webm" : ""}`,
            };
          }),
        };

        // Cache for 24 hours
        await redis.set(`ghost:stickerset_v2:${packName}`, JSON.stringify(mappedSet), { ex: 86400 });
        sets.push(mappedSet);
      }
    }

    return new Response(JSON.stringify(sets), {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        "Pragma": "no-cache",
        "Expires": "0",
      }
    });
  } catch (err) {
    console.error("Stickers list route error:", err);
    return new Response("Server error", { status: 500 });
  }
}

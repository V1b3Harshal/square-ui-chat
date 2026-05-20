import { redis, parseRedisJson } from "@/lib/redis";

export const runtime = "edge";

const TELEGRAM_WEBHOOK_SECRET = process.env.TELEGRAM_WEBHOOK_SECRET;

const FUNNY_MEMES: Record<string, string> = {
  "Rahul Gandhi": "/sounds/funny-sounds/Rahul_Ghandi_Khatam.mp3",
  "Joking": "/sounds/funny-sounds/Voicy_I_am_joking.mp3",
  "Uthale Re Deva": "/sounds/funny-sounds/Voicy_Uthale_re_deva_uthale_re_baba.mp3",
  "Kehna Kya": "/sounds/funny-sounds/Voicy_Are_kehna_kya_chahte_ho.mp3",
  "Hey Ma Mataji": "/sounds/funny-sounds/Voicy_Hey_Ma_Mataji.mp3",
  "Mamma Mia": "/sounds/funny-sounds/Voicy_Mamma_mia.mp3",
  "Moye Moye": "/sounds/funny-sounds/Voicy_Moye_More.mp3",
  "Paisa Paisa": "/sounds/funny-sounds/Voicy_Paisa_hi_paisa.mp3",
  "Abe Sale": "/sounds/funny-sounds/Voicy_Vasooli_Abe_sale.mp3",
  "Emotional Damage": "/sounds/funny-sounds/emotional_damage_meme.mp3",
  "Faaah": "/sounds/funny-sounds/faaah.mp3",
  "Fah Long": "/sounds/funny-sounds/fahhhhhhhhhhhhhh.mp3",
  "Family Dekhte": "/sounds/funny-sounds/family_dekhte_hain_nahi_to.mp3",
  "Jo Gareeb": "/sounds/funny-sounds/jo_gareeb_hove_naa.mp3",
  "Modi Bhojyam": "/sounds/funny-sounds/modi_ji_bhojyam.mp3",
  "Very Handsome": "/sounds/funny-sounds/wow_kya_ladka_hai_very_handsome_boy.mp3",
  "Yamate Kudesai": "/sounds/funny-sounds/yamate_kudesai.mp3",
};

const REACTION_MEMES: Record<string, string> = {
  "Aaye": "/sounds/reaction-sounds/Aaye.mp3",
  "Chalo": "/sounds/reaction-sounds/Chalo.mp3",
  "Cheering": "/sounds/reaction-sounds/Crowd-cheering-and-clapping.mp3",
  "Hhh": "/sounds/reaction-sounds/Hhh.mp3",
  "Rubber Duck": "/sounds/reaction-sounds/Rubber-Duck-Sound.mp3",
  "Duck Quack": "/sounds/reaction-sounds/Rubber-Duckie-Quack.mp3",
  "Technologiya": "/sounds/reaction-sounds/Technologiya.mp3",
  "Audience Awww": "/sounds/reaction-sounds/audience-awwww.mp3",
  "Ba Dum Tss": "/sounds/reaction-sounds/ba-dun-tss.mp3",
  "Bruh": "/sounds/reaction-sounds/bruh.mp3",
  "Cartoon Dizzy": "/sounds/reaction-sounds/cartoon-dizzy.mp3",
  "Censored Beep": "/sounds/reaction-sounds/censored-beep.mp3",
  "Clock Ticking": "/sounds/reaction-sounds/clock-ticking.mp3",
  "Crickets": "/sounds/reaction-sounds/crickets-chirping.mp3",
  "Booing": "/sounds/reaction-sounds/crowd-booing.mp3",
  "Spongebob Sad": "/sounds/reaction-sounds/disappointed-spongebob.mp3",
  "Dramatic Boom": "/sounds/reaction-sounds/dramatic-boom.mp3",
  "Fail": "/sounds/reaction-sounds/fail.mp3",
  "Fart": "/sounds/reaction-sounds/fart.mp3",
  "FBI Open Up": "/sounds/reaction-sounds/fbi-open-up.mp3",
  "Heavenly Music": "/sounds/reaction-sounds/heavenly-music.mp3",
  "Hehe Boy": "/sounds/reaction-sounds/hehe-boy.mp3",
  "Kids Cheering": "/sounds/reaction-sounds/kids_cheering.mp3",
  "Kissing": "/sounds/reaction-sounds/kissing.mp3",
  "Mystery": "/sounds/reaction-sounds/mystery.mp3",
  "Nioce": "/sounds/reaction-sounds/nioce.mp3",
  "Oh My God": "/sounds/reaction-sounds/oooh-my-god.mp3",
  "Record Scratch": "/sounds/reaction-sounds/record-scratch-wut.mp3",
  "Wah Wah": "/sounds/reaction-sounds/wah-wah.mp3",
  "Windows XP": "/sounds/reaction-sounds/windows-xp-shutdown.mp3",
  "Wow Anime": "/sounds/reaction-sounds/wow-anime.mp3",
  "Yeehaww": "/sounds/reaction-sounds/yeehaww.mp3",
};

async function getCompiledSounds(redisInstance: any): Promise<Record<string, string>> {
  const customJson = await redisInstance.get("ghost:custom_sounds");
  let custom: Record<string, string> = {};
  if (customJson) {
    try {
      custom = typeof customJson === "string" ? JSON.parse(customJson) : customJson;
    } catch {}
  }
  
  const blacklistedJson = await redisInstance.get("ghost:deleted_sounds");
  let blacklisted: string[] = [];
  if (blacklistedJson) {
    try {
      blacklisted = typeof blacklistedJson === "string" ? JSON.parse(blacklistedJson) : blacklistedJson;
    } catch {}
  }
  
  const allMerged = { ...FUNNY_MEMES, ...REACTION_MEMES, ...custom };
  const cleaned: Record<string, string> = {};
  for (const [name, url] of Object.entries(allMerged)) {
    const isDeleted = blacklisted.some(item => item.toLowerCase() === name.toLowerCase());
    if (!isDeleted) {
      cleaned[name] = url;
    }
  }
  return cleaned;
}

async function findSoundUrl(redisInstance: any, query: string): Promise<{ name: string; url: string } | null> {
  const q = query.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!q) return null;
  const allSounds = await getCompiledSounds(redisInstance);
  for (const [name, url] of Object.entries(allSounds)) {
    const cleanName = name.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (cleanName === q || cleanName.includes(q) || q.includes(cleanName)) {
      return { name, url };
    }
  }
  return null;
}

export async function POST(req: Request) {
  try {
    const url = new URL(req.url);
    const secret = url.searchParams.get("secret");
    const headerSecret = req.headers.get("X-Telegram-Bot-Api-Secret-Token");
    if (secret !== TELEGRAM_WEBHOOK_SECRET && headerSecret !== TELEGRAM_WEBHOOK_SECRET) {
      return new Response("Unauthorized", { status: 401 });
    }

    const update = await req.json();
    const botToken = process.env.TELEGRAM_BOT_TOKEN!;

    // Track admin as online
    await redis.set("ghost:admin:lastseen", Date.now(), { ex: 3600 });

    // ── CALLBACK QUERY (button press) ──
    if (update.callback_query) {
      const { id: queryId, data, message } = update.callback_query;
      const chatId = message?.chat?.id;
      const msgId = message?.message_id;

      let answered = false;

      const active = await redis.get("ghost:active");
      const sessionId = parseRedisJson(active)?.sessionId;

      if (data === "cmd_kick") {
        if (sessionId) {
          await redis.set(`ghost:kill:${sessionId}`, "1", { ex: 30 });
          await redis.del("ghost:active");
          await redis.del(`ghost:timer:${sessionId}`);
          await redis.del(`ghost:replies:${sessionId}`);
        }
        await editMsg(botToken, chatId, msgId, "🦵 Session ended.");

      } else if (data === "cmd_call_cancel") {
        if (sessionId) {
          await redis.del(`ghost:call:${sessionId}`);
          await pushReply(sessionId, { type: "call_ended" });
        }
        await editMsg(botToken, chatId, msgId, "🛑 Call cancelled.");

      } else if (data?.startsWith("cmd_call_deny_")) {
        const targetSessionId = data.replace("cmd_call_deny_", "");
        if (targetSessionId) {
          await redis.del(`ghost:call:${targetSessionId}`);
          await pushReply(targetSessionId, { type: "call_ended" });
        }
        await editMsg(botToken, chatId, msgId, "❌ Call declined.");

      } else if (data?.startsWith("cmd_timer_")) {
        const arg = data.replace("cmd_timer_", "");
        if (arg === "off") {
          if (sessionId) {
            await redis.del(`ghost:timer:${sessionId}`);
            await pushReply(sessionId, { type: "timer", endsAt: null });
          }
          await editMsg(botToken, chatId, msgId, "⏱ Timer off.");
        } else {
          const mins = parseInt(arg);
          if (sessionId && !isNaN(mins)) {
            const endsAt = Date.now() + mins * 60 * 1000;
            await redis.set(`ghost:timer:${sessionId}`, JSON.stringify({ endsAt }), { ex: mins * 60 + 60 });
            await pushReply(sessionId, { type: "timer", endsAt });
          }
          await editMsg(botToken, chatId, msgId, `⏱ ${mins}m timer set.`);
        }

      } else if (data === "cmd_dismiss") {
        await delMsg(botToken, chatId, msgId);
      } else if (data?.startsWith("cmd_delpack_")) {
        const packName = data.replace("cmd_delpack_", "");
        const packsJson = await redis.get<string>("ghost:sticker_packs");
        let packs: string[] = [];
        if (packsJson) {
          try {
            packs = typeof packsJson === "string" ? JSON.parse(packsJson) : packsJson;
          } catch {}
        }
        if (packs.includes(packName)) {
          packs = packs.filter(p => p !== packName);
          await redis.set("ghost:sticker_packs", JSON.stringify(packs));
          await redis.del(`ghost:stickerset_v2:${packName}`);
          await editMsg(botToken, chatId, msgId, `❌ Sticker pack "${packName}" deleted.`);
        } else {
          await editMsg(botToken, chatId, msgId, `❌ Sticker pack "${packName}" was already deleted.`);
        }
      } else if (data === "cmd_help") {
        const helpText = `ℹ️ *GhostChat Admin Commands*:\n\n` +
          `⏱ *Session, Timers & Status*:\n` +
          `• \`/start\` or \`/menu\` - Show session controls\n` +
          `• \`/kick\` or \`/end\` - End the session\n` +
          `• \`/timer <mins>\` - Set timer (e.g. \`/timer 15\` or \`/timer off\`)\n` +
          `• \`/status <time> <msg>\` - Set busy status (e.g. \`/status 5hr sleeping\` or \`/status off\`)\n` +
          `• \`/statuskill\` - Clear busy status instantly\n` +
          `• \`/call\` or \`/vc\` - Start a video/audio call with the user\n\n` +
          `🎵 *Meme Soundboard*:\n` +
          `• \`/sounds\` or \`/sound\` - Browse interactive soundboard\n` +
          `• \`/sound <name>\` - Play a sound instantly (e.g. \`/sound fart\` or \`/sound bruh\`)\n` +
          `• \`/addsound <name>\` (Reply to voice note/audio file) - Save a custom sound!\n` +
          `• \`/addsound <name> <url>\` - Register direct sound URL\n` +
          `• \`/delsound <name>\` - Delete default or custom sound\n` +
          `• \`/soundpack\` or \`/listsounds\` - List registered sounds with inline delete buttons\n\n` +
          `🗑 *Messages & Clears*:\n` +
          `• \`/del\` (Reply to message) - Delete from web UI\n` +
          `• \`/clrall\` - Clear web chat instantly\n` +
          `• \`/clr\` (Reply to message) - Clear chat up to that point\n\n` +
          `📦 *Stickers & Favorites*:\n` +
          `• Paste any \`t.me/addstickers/...\` link to register a pack!\n` +
          `• \`/addss <pack_name>\` - Register pack manually\n` +
          `• \`/addss\` (Reply to sticker) - Add to Favorites\n` +
          `• \`/delss <pack_name>\` - Unregister pack\n` +
          `• \`/delss\` (Reply to sticker) - Remove from Favorites\n` +
          `• \`/packs\` or \`/listss\` - List registered pack names\n` +
          `• \`/sspack\` - List packs with inline delete buttons\n` +
          `• \`/command\` or \`/favss\` - Send all favorites to chat\n` +
          `• \`/clrallfav\` - Clear all favorites`;
        await sendMsg(botToken, chatId, helpText, true);
      } else if (data === "snd_cat_main") {
        await editMsg(botToken, chatId, msgId, "🔊 *Meme Soundboard*\nChoose a category to play a sound instantly in the user's browser:", [
          [
            { text: "😂 Funny Memes", callback_data: "snd_cat_funny" },
            { text: "🎭 Reaction Sounds", callback_data: "snd_cat_reaction" }
          ],
          [
            { text: "✨ Custom Sounds", callback_data: "snd_cat_custom" },
            { text: "❌ Close Menu", callback_data: "cmd_dismiss" }
          ]
        ]);
      } else if (data === "snd_cat_funny") {
        const buttons = [];
        const entries = Object.keys(FUNNY_MEMES);
        for (let i = 0; i < entries.length; i += 2) {
          const row = [];
          row.push({ text: entries[i], callback_data: `snd_play_${entries[i].replace(/\s+/g, "_").toLowerCase()}` });
          if (i + 1 < entries.length) {
            row.push({ text: entries[i + 1], callback_data: `snd_play_${entries[i + 1].replace(/\s+/g, "_").toLowerCase()}` });
          }
          buttons.push(row);
        }
        buttons.push([{ text: "⬅️ Back to Categories", callback_data: "snd_cat_main" }]);
        await editMsg(botToken, chatId, msgId, "😂 *Funny Meme Sounds*:\nClick any button to play instantly!", buttons);
      } else if (data === "snd_cat_reaction") {
        const buttons = [];
        const entries = Object.keys(REACTION_MEMES);
        for (let i = 0; i < entries.length; i += 2) {
          const row = [];
          row.push({ text: entries[i], callback_data: `snd_play_${entries[i].replace(/\s+/g, "_").toLowerCase()}` });
          if (i + 1 < entries.length) {
            row.push({ text: entries[i + 1], callback_data: `snd_play_${entries[i + 1].replace(/\s+/g, "_").toLowerCase()}` });
          }
          buttons.push(row);
        }
        buttons.push([{ text: "⬅️ Back to Categories", callback_data: "snd_cat_main" }]);
        await editMsg(botToken, chatId, msgId, "🎭 *Reaction Sounds*:\nClick any button to play instantly!", buttons);
      } else if (data === "snd_cat_custom") {
        const customJson = await redis.get("ghost:custom_sounds");
        let custom: Record<string, string> = {};
        if (customJson) {
          try {
            custom = typeof customJson === "string" ? JSON.parse(customJson) : customJson;
          } catch {}
        }
        
        const blacklistedJson = await redis.get("ghost:deleted_sounds");
        let blacklisted: string[] = [];
        if (blacklistedJson) {
          try {
            blacklisted = typeof blacklistedJson === "string" ? JSON.parse(blacklistedJson) : blacklistedJson;
          } catch {}
        }
        
        const activeCustom: Record<string, string> = {};
        for (const [name, url] of Object.entries(custom)) {
          if (!blacklisted.some(item => item.toLowerCase() === name.toLowerCase())) {
            activeCustom[name] = url;
          }
        }

        const entries = Object.keys(activeCustom);
        if (entries.length === 0) {
          await editMsg(botToken, chatId, msgId, "✨ *Custom Sounds*:\nNo custom sounds registered yet! Send `/addsound <name>` replying to a voice note or direct audio file to register one.", [
            [{ text: "⬅️ Back to Categories", callback_data: "snd_cat_main" }]
          ]);
        } else {
          const buttons = [];
          for (let i = 0; i < entries.length; i += 2) {
            const row = [];
            row.push({ text: entries[i], callback_data: `snd_play_${entries[i].replace(/\s+/g, "_").toLowerCase()}` });
            if (i + 1 < entries.length) {
              row.push({ text: entries[i + 1], callback_data: `snd_play_${entries[i + 1].replace(/\s+/g, "_").toLowerCase()}` });
            }
            buttons.push(row);
          }
          buttons.push([{ text: "⬅️ Back to Categories", callback_data: "snd_cat_main" }]);
          await editMsg(botToken, chatId, msgId, "✨ *Custom Sounds*:\nClick any button to play instantly!", buttons);
        }
      } else if (data?.startsWith("cmd_delsnd_")) {
        const key = data.replace("cmd_delsnd_", "");
        if (sessionId) {
          const allSounds = await getCompiledSounds(redis);
          let foundName = "";
          for (const name of Object.keys(allSounds)) {
            if (name.replace(/\s+/g, "_").toLowerCase() === key.toLowerCase()) {
              foundName = name;
              break;
            }
          }
          if (foundName) {
            // 1. Remove from custom sounds
            const customJson = await redis.get("ghost:custom_sounds");
            let custom: Record<string, string> = {};
            if (customJson) {
              try {
                custom = typeof customJson === "string" ? JSON.parse(customJson) : customJson;
              } catch {}
            }
            delete custom[foundName];
            await redis.set("ghost:custom_sounds", JSON.stringify(custom));

            // 2. Add to blacklist
            const blacklistedJson = await redis.get("ghost:deleted_sounds");
            let blacklisted: string[] = [];
            if (blacklistedJson) {
              try {
                blacklisted = typeof blacklistedJson === "string" ? JSON.parse(blacklistedJson) : blacklistedJson;
              } catch {}
            }
            if (!blacklisted.some(item => item.toLowerCase() === foundName.toLowerCase())) {
              blacklisted.push(foundName);
              await redis.set("ghost:deleted_sounds", JSON.stringify(blacklisted));
            }

            await editMsg(botToken, chatId, msgId, `🗑️ Sound *${foundName}* was deleted.`);
            await answerCb(botToken, queryId, `🗑️ Deleted: ${foundName}`);
            answered = true;
          } else {
            await editMsg(botToken, chatId, msgId, `❌ Sound not found or already deleted.`);
          }
        }
      } else if (data?.startsWith("snd_play_")) {
        const key = data.replace("snd_play_", "");
        if (sessionId) {
          const allSounds = await getCompiledSounds(redis);
          let foundName = "";
          let foundUrl = "";
          for (const [name, url] of Object.entries(allSounds)) {
            if (name.replace(/\s+/g, "_").toLowerCase() === key.toLowerCase()) {
              foundName = name;
              foundUrl = url;
              break;
            }
          }
          if (foundUrl) {
            await pushReply(sessionId, { type: "sound", name: foundName, url: foundUrl });
            await answerCb(botToken, queryId, `🔊 Played: ${foundName}`);
            answered = true;
          }
        }
      }

      if (!answered) {
        await answerCb(botToken, queryId);
      }

      return new Response("OK");
    }

    // ── REACTION ──
    if (update.message_reaction) {
      const { message_id, new_reaction, user } = update.message_reaction;
      const emoji = new_reaction?.[0]?.emoji ?? null;
      const isBot = user?.is_bot ?? false;
      const active = await redis.get("ghost:active");
      const sessionId = parseRedisJson(active)?.sessionId;
      if (sessionId) {
        const mapStr = await redis.get(`ghost:tgmap:${sessionId}:${message_id}`);
        if (mapStr) {
          const map = typeof mapStr === "string" ? JSON.parse(mapStr) : mapStr;
          await pushReply(sessionId, { type: "reaction", targetId: map.webId, emoji, isBot });
        }
      }
      return new Response("OK");
    }

    if (!update.message) return new Response("OK");

    const { text, photo, caption } = update.message;
    const tgMsgId = update.message.message_id;
    const chatId = update.message.chat.id;

    console.log(`[webhook] Received Telegram text: "${text}"`);

    // Robust Command Parser
    let msgText = text || "";
    let command = "";
    let commandArg = "";

    if (msgText.startsWith("/")) {
      const parts = msgText.split(/\s+/);
      const firstWord = parts[0];
      const cmdMatch = firstWord.match(/^(\/\w+)(?:@\w+)?$/);
      if (cmdMatch) {
        command = cmdMatch[1].toLowerCase();
        commandArg = parts.slice(1).join(" ").trim();
      }
    } else if (msgText.includes("t.me/addstickers/") || msgText.includes("telegram.me/addstickers/")) {
      command = "/addss";
      commandArg = msgText.trim();
    }

    // Commands
    if (command === "/kick" || command === "/end") {
      const active = await redis.get("ghost:active");
      const sessionId = parseRedisJson(active)?.sessionId;
      if (sessionId) {
        await redis.set(`ghost:kill:${sessionId}`, "1", { ex: 30 });
        await redis.del("ghost:active");
        await redis.del(`ghost:timer:${sessionId}`);
        await redis.del(`ghost:replies:${sessionId}`);
        await sendMsg(botToken, chatId, "🦵 Session ended.");
      } else {
        await sendMsg(botToken, chatId, "⚪ No active session.");
      }
      return new Response("OK");
    }

    if (command === "/call" || command === "/vc") {
      const active = await redis.get("ghost:active");
      const sessionId = parseRedisJson(active)?.sessionId;
      if (sessionId) {
        const roomName = `room_${sessionId}`;
        const callState = {
          status: "ringing",
          roomName,
          caller: "admin",
          timestamp: Date.now(),
        };
        await redis.set(`ghost:call:${sessionId}`, JSON.stringify(callState), { ex: 60 });
        await pushReply(sessionId, { type: "call_invite", roomName, video: true });

        const host = req.headers.get("host") || "localhost:3000";
        const isLocal = host.includes("localhost") || host.includes("127.0.0.1");
        const proto = isLocal ? "http" : "https";
        const joinUrl = `${proto}://${host}/?sessionId=${sessionId}&joinCall=${roomName}&role=admin`;

        await sendWithButtons(botToken, chatId, `📞 *Calling User...*\nClick the button below to join the room once the user accepts, or join directly now!`, [
          [
            { text: "✅ Join Call", url: joinUrl },
            { text: "❌ Cancel Call", callback_data: "cmd_call_cancel" }
          ]
        ]);
      } else {
        await sendMsg(botToken, chatId, "❌ No active session to call.");
      }
      return new Response("OK");
    }

    if (command === "/menu" || command === "/start") {
      const active = await redis.get("ghost:active");
      if (!active) {
        await sendMsg(botToken, chatId, "⚪ No active session.");
        return new Response("OK");
      }
      const s = parseRedisJson(active);
      await sendWithButtons(botToken, chatId,
        `👤 *${s?.userName}* is here`,
        [
          [
            { text: "⏱ 5m", callback_data: "cmd_timer_5" },
            { text: "⏱ 15m", callback_data: "cmd_timer_15" },
            { text: "⏱ 30m", callback_data: "cmd_timer_30" },
            { text: "⏱ off", callback_data: "cmd_timer_off" },
          ],
          [
            { text: "🔊 Soundboard", callback_data: "snd_cat_main" },
            { text: "❓ Help Guide", callback_data: "cmd_help" },
            { text: "🦵 End Session", callback_data: "cmd_kick" }
          ],
        ]
      );
      return new Response("OK");
    }

    if (command === "/help") {
      const helpText = `ℹ️ *GhostChat Admin Commands*:\n\n` +
        `⏱ *Session, Timers & Status*:\n` +
        `• \`/start\` or \`/menu\` - Show session controls\n` +
        `• \`/kick\` or \`/end\` - End the session\n` +
        `• \`/timer <mins>\` - Set timer (e.g. \`/timer 15\` or \`/timer off\`)\n` +
        `• \`/status <time> <msg>\` - Set busy status (e.g. \`/status 5hr sleeping\` or \`/status off\`)\n` +
        `• \`/statuskill\` - Clear busy status instantly\n` +
        `• \`/call\` or \`/vc\` - Start a video/audio call with the user\n\n` +
        `🎵 *Meme Soundboard*:\n` +
        `• \`/sounds\` or \`/sound\` - Browse interactive soundboard\n` +
        `• \`/sound <name>\` - Play a sound instantly (e.g. \`/sound fart\` or \`/sound bruh\`)\n\n` +
        `🗑 *Messages & Clears*:\n` +
        `• \`/del\` (Reply to message) - Delete from web UI\n` +
        `• \`/clrall\` - Clear web chat instantly\n` +
        `• \`/clr\` (Reply to message) - Clear chat up to that point\n\n` +
        `📦 *Stickers & Favorites*:\n` +
        `• Paste any \`t.me/addstickers/...\` link to register a pack!\n` +
        `• \`/addss <pack_name>\` - Register pack manually\n` +
        `• \`/addss\` (Reply to sticker) - Add to Favorites\n` +
        `• \`/delss <pack_name>\` - Unregister pack\n` +
        `• \`/delss\` (Reply to sticker) - Remove from Favorites\n` +
        `• \`/packs\` or \`/listss\` - List registered pack names\n` +
        `• \`/sspack\` - List packs with inline delete buttons\n` +
        `• \`/command\` or \`/favss\` - Send all favorites to chat\n` +
        `• \`/clrallfav\` - Clear all favorites`;
      await sendMsg(botToken, chatId, helpText, true);
      return new Response("OK");
    }

    if (command === "/timer") {
      const active = await redis.get("ghost:active");
      const sessionId = parseRedisJson(active)?.sessionId;
      if (!sessionId) return new Response("OK");
      const arg = commandArg.toLowerCase();
      if (arg === "off") {
        await redis.del(`ghost:timer:${sessionId}`);
        await pushReply(sessionId, { type: "timer", endsAt: null });
        await sendMsg(botToken, chatId, "⏱ Timer off.");
      } else {
        const mins = parseFloat(arg.replace("min", "").replace("m", ""));
        if (!isNaN(mins) && mins > 0) {
          const endsAt = Date.now() + mins * 60 * 1000;
          await redis.set(`ghost:timer:${sessionId}`, JSON.stringify({ endsAt }), { ex: Math.ceil(mins * 60) + 60 });
          await pushReply(sessionId, { type: "timer", endsAt });
          await sendMsg(botToken, chatId, `⏱ ${mins}m timer set.`);
        }
      }
      return new Response("OK");
    }

    if (command === "/del") {
      const active = await redis.get("ghost:active");
      const sessionId = parseRedisJson(active)?.sessionId;
      if (!sessionId || !update.message.reply_to_message) {
        await sendMsg(botToken, chatId, "❌ Reply to a message with /del");
        return new Response("OK");
      }
      const replyMsgId = update.message.reply_to_message.message_id;
      const mapStr = await redis.get(`ghost:tgmap:${sessionId}:${replyMsgId}`);
      if (mapStr) {
        const map = typeof mapStr === "string" ? JSON.parse(mapStr) : mapStr;
        await pushReply(sessionId, { type: "delete", targetId: map.webId });
        await sendMsg(botToken, chatId, "🗑 Deleted from UI.");
      }
      return new Response("OK");
    }

    if (command === "/clrall") {
      const active = await redis.get("ghost:active");
      const sessionId = parseRedisJson(active)?.sessionId;
      if (!sessionId) {
        await sendMsg(botToken, chatId, "⚪ No active session to clear.");
        return new Response("OK");
      }
      await pushReply(sessionId, { type: "clear_all" });
      await sendMsg(botToken, chatId, "🧹 Whole chat history cleared instantly!");
      return new Response("OK");
    }

    if (command === "/sound" || command === "/sounds") {
      const active = await redis.get("ghost:active");
      const sessionId = parseRedisJson(active)?.sessionId;
      if (!sessionId) {
        await sendMsg(botToken, chatId, "⚪ No active session to play sounds.");
        return new Response("OK");
      }

      const query = commandArg.trim();
      if (!query) {
        await sendWithButtons(botToken, chatId, "🔊 *Meme Soundboard*\nChoose a category to play a sound instantly in the user's browser:", [
          [
            { text: "😂 Funny Memes", callback_data: "snd_cat_funny" },
            { text: "🎭 Reaction Sounds", callback_data: "snd_cat_reaction" }
          ],
          [
            { text: "✨ Custom Sounds", callback_data: "snd_cat_custom" },
            { text: "❌ Close Menu", callback_data: "cmd_dismiss" }
          ]
        ]);
        return new Response("OK");
      }

      const found = await findSoundUrl(redis, query);
      if (found) {
        await pushReply(sessionId, { type: "sound", name: found.name, url: found.url });
        await sendMsg(botToken, chatId, `🔊 Played: *${found.name}*`, true);
      } else {
        await sendMsg(botToken, chatId, `❌ Sound for "*${query}*" not found. Send \`/sounds\` without args to browse.`, true);
      }
      return new Response("OK");
    }

    if (command === "/addsound") {
      const active = await redis.get("ghost:active");
      const sessionId = parseRedisJson(active)?.sessionId;
      if (!sessionId) {
        await sendMsg(botToken, chatId, "⚪ No active session to add custom sounds.");
        return new Response("OK");
      }

      let soundName = "";
      let soundUrl = "";

      const arg = commandArg.trim();
      const replyMsg = update.message.reply_to_message;
      if (replyMsg && (replyMsg.audio || replyMsg.voice)) {
        const fileId = replyMsg.audio ? replyMsg.audio.file_id : replyMsg.voice.file_id;
        soundName = arg || (replyMsg.audio ? replyMsg.audio.title || "custom_audio" : "custom_voice");
        
        try {
          const fileRes = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${fileId}`);
          const fileData = await fileRes.json();
          if (fileData.ok && fileData.result?.file_path) {
            soundUrl = `https://api.telegram.org/file/bot${botToken}/${fileData.result.file_path}`;
          }
        } catch (err) {
          console.error("Error fetching file path from TG:", err);
        }
      } else {
        const parts = arg.split(/\s+/);
        if (parts.length >= 2) {
          soundName = parts[0];
          soundUrl = parts.slice(1).join(" ").trim();
        }
      }

      if (!soundName || !soundUrl) {
        await sendMsg(botToken, chatId, "❌ Usage:\n• Reply to a voice note/audio file with `/addsound <name>`\n• Send `/addsound <name> <direct_mp3_url>`", true);
        return new Response("OK");
      }

      const customJson = await redis.get("ghost:custom_sounds");
      let custom: Record<string, string> = {};
      if (customJson) {
        try {
          custom = typeof customJson === "string" ? JSON.parse(customJson) : customJson;
        } catch {}
      }

      custom[soundName] = soundUrl;
      await redis.set("ghost:custom_sounds", JSON.stringify(custom));

      const blacklistedJson = await redis.get("ghost:deleted_sounds");
      let blacklisted: string[] = [];
      if (blacklistedJson) {
        try {
          blacklisted = typeof blacklistedJson === "string" ? JSON.parse(blacklistedJson) : blacklistedJson;
        } catch {}
      }
      const filteredBlacklist = blacklisted.filter(item => item.toLowerCase() !== soundName.toLowerCase());
      await redis.set("ghost:deleted_sounds", JSON.stringify(filteredBlacklist));

      await sendMsg(botToken, chatId, `✅ Custom sound *${soundName}* registered successfully!\nURL: \`${soundUrl}\``, true);
      return new Response("OK");
    }

    if (command === "/delsound") {
      const active = await redis.get("ghost:active");
      const sessionId = parseRedisJson(active)?.sessionId;
      if (!sessionId) {
        await sendMsg(botToken, chatId, "⚪ No active session to delete sounds.");
        return new Response("OK");
      }

      let soundName = commandArg.trim();
      const replyMsg = update.message.reply_to_message;
      if (!soundName && replyMsg && (replyMsg.audio || replyMsg.voice)) {
        soundName = replyMsg.audio ? replyMsg.audio.title || "" : "";
      }

      if (!soundName) {
        await sendMsg(botToken, chatId, "❌ Usage:\n• Send `/delsound <sound_name>` to delete a default or custom sound\n• Reply to a sound message with `/delsound`", true);
        return new Response("OK");
      }

      const customJson = await redis.get("ghost:custom_sounds");
      let custom: Record<string, string> = {};
      let removedFromCustom = false;
      if (customJson) {
        try {
          custom = typeof customJson === "string" ? JSON.parse(customJson) : customJson;
        } catch {}
      }

      for (const key of Object.keys(custom)) {
        if (key.toLowerCase() === soundName.toLowerCase()) {
          delete custom[key];
          removedFromCustom = true;
        }
      }

      if (removedFromCustom) {
        await redis.set("ghost:custom_sounds", JSON.stringify(custom));
      }

      const blacklistedJson = await redis.get("ghost:deleted_sounds");
      let blacklisted: string[] = [];
      if (blacklistedJson) {
        try {
          blacklisted = typeof blacklistedJson === "string" ? JSON.parse(blacklistedJson) : blacklistedJson;
        } catch {}
      }

      if (!blacklisted.some(item => item.toLowerCase() === soundName.toLowerCase())) {
        blacklisted.push(soundName);
        await redis.set("ghost:deleted_sounds", JSON.stringify(blacklisted));
      }

      await sendMsg(botToken, chatId, `🗑️ Sound *${soundName}* successfully deleted from system!`, true);
      return new Response("OK");
    }

    if (command === "/soundpack" || command === "/listsounds" || command === "/listsnd") {
      const active = await redis.get("ghost:active");
      const sessionId = parseRedisJson(active)?.sessionId;
      if (!sessionId) {
        await sendMsg(botToken, chatId, "⚪ No active session to list sounds.");
        return new Response("OK");
      }

      const allSounds = await getCompiledSounds(redis);
      const keys = Object.keys(allSounds);
      if (keys.length === 0) {
        await sendMsg(botToken, chatId, "🔊 No active sounds registered in the system.");
      } else {
        await sendMsg(botToken, chatId, `🔊 Found *${keys.length}* active sounds. Tap inline delete buttons below to manage them:`, true);
        for (const name of keys) {
          await sendWithButtons(botToken, chatId, `🔊 Sound: *${name}*`, [
            [
              { text: `🗑️ Delete ${name}`, callback_data: `cmd_delsnd_${name.replace(/\s+/g, "_").toLowerCase()}` }
            ]
          ]);
        }
      }
      return new Response("OK");
    }

    if (command === "/clr") {
      const active = await redis.get("ghost:active");
      const sessionId = parseRedisJson(active)?.sessionId;
      if (!sessionId) {
        await sendMsg(botToken, chatId, "⚪ No active session to clear.");
        return new Response("OK");
      }
      if (!update.message.reply_to_message) {
        await sendMsg(botToken, chatId, "❌ Reply to an old message with `/clr` to clear chat history up to that point.", true);
        return new Response("OK");
      }
      const replyMsgId = update.message.reply_to_message.message_id;
      const mapStr = await redis.get(`ghost:tgmap:${sessionId}:${replyMsgId}`);
      if (mapStr) {
        const map = typeof mapStr === "string" ? JSON.parse(mapStr) : mapStr;
        await pushReply(sessionId, { type: "clear_till", targetId: map.webId });
        await sendMsg(botToken, chatId, "🧹 Chat history cleared up to the selected message.");
      } else {
        await sendMsg(botToken, chatId, "❌ Could not find chat history mapping for the replied message.");
      }
      return new Response("OK");
    }

    if (command === "/status") {
      const arg = commandArg.trim();
      if (!arg || arg.toLowerCase() === "off") {
        await redis.del("ghost:status");
        await sendMsg(botToken, chatId, "📢 Status cleared.");
        return new Response("OK");
      }

      // Parse time and text: e.g. "5hr sleeping..." or "2min washroom"
      const match = arg.match(/^(\d+(?:\.\d+)?)\s*(min|m|hr|h|d|day|s|sec)?\s+(.+)$/i);
      if (!match) {
        await sendMsg(botToken, chatId, "❌ Invalid status usage.\nUsage:\n• `/status <time> <message>`\nExample: `/status 5hr sleeping` or `/status 2min washroom` or `/status off` to turn off.", true);
        return new Response("OK");
      }

      const val = parseFloat(match[1]);
      const unit = (match[2] || "m").toLowerCase();
      const statusText = match[3].trim();

      let durationMs = 0;
      if (unit.startsWith("m")) durationMs = val * 60 * 1000;
      else if (unit.startsWith("h")) durationMs = val * 60 * 60 * 1000;
      else if (unit.startsWith("d")) durationMs = val * 24 * 60 * 60 * 1000;
      else if (unit.startsWith("s")) durationMs = val * 1000;

      const endsAt = Date.now() + durationMs;
      await redis.set("ghost:status", JSON.stringify({ text: statusText, endsAt }));
      
      const timeStr = unit.startsWith("m") ? `${val} minutes` : unit.startsWith("h") ? `${val} hours` : `${val} days`;
      await sendMsg(botToken, chatId, `📢 Status set for ${timeStr}:\n"${statusText}"`);
      return new Response("OK");
    }

    if (command === "/statuskill") {
      await redis.del("ghost:status");
      const active = await redis.get("ghost:active");
      const sessionId = parseRedisJson(active)?.sessionId;
      if (sessionId) {
        await redis.del(`ghost:status_msg_count:${sessionId}`);
      }
      await sendMsg(botToken, chatId, "🧹 All busy statuses and message count blocks cleared!");
      return new Response("OK");
    }

    if (command === "/command" || command === "/favss" || command === "/fav") {
      let favs: any[] = [];
      const favsJson = await redis.get("ghost:favorite_stickers");
      if (favsJson) {
        try {
          favs = typeof favsJson === "string" ? JSON.parse(favsJson) : favsJson;
        } catch {}
      }
      if (favs.length === 0) {
        await sendMsg(botToken, chatId, "⭐ No favorite stickers registered yet.");
      } else {
        await sendMsg(botToken, chatId, `⭐ Sending all *${favs.length}* favorite stickers:`, true);
        for (const fav of favs) {
          const isVideo = fav.is_video || false;
          const endpoint = isVideo ? "sendPhoto" : "sendSticker";
          const payloadKey = isVideo ? "photo" : "sticker";
          await fetch(`https://api.telegram.org/bot${botToken}/${endpoint}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chat_id: chatId,
              [payloadKey]: fav.file_id,
            }),
          });
        }
      }
      return new Response("OK");
    }

    if (command === "/clrallfav") {
      await redis.set("ghost:favorite_stickers", JSON.stringify([]));
      await sendMsg(botToken, chatId, "🗑️ All favorite stickers have been successfully cleared!");
      return new Response("OK");
    }

    if (command === "/sspack") {
      const packsJson = await redis.get<string>("ghost:sticker_packs");
      let packs: string[] = [];
      if (packsJson) {
        try {
          packs = typeof packsJson === "string" ? JSON.parse(packsJson) : packsJson;
        } catch {}
      }
      if (packs.length === 0) {
        await sendMsg(botToken, chatId, "📦 No registered sticker packs found in system. Use `/addss <link>` to register one.", true);
      } else {
        await sendMsg(botToken, chatId, `📦 Found *${packs.length}* sticker packs in system:`, true);
        for (const pack of packs) {
          await sendWithButtons(botToken, chatId, `📦 Pack Name: \`${pack}\``, [
            [
              { text: `🗑️ Delete ${pack}`, callback_data: `cmd_delpack_${pack}` }
            ]
          ]);
        }
      }
      return new Response("OK");
    }

    // ── STICKER COMMANDS (add, remove, list) ──
    if (command === "/addss") {
      const rawArg = commandArg;
      if (!rawArg) {
        // Check if it is a reply to a sticker
        if (update.message.reply_to_message?.sticker) {
          const s = update.message.reply_to_message.sticker;
          let favs: any[] = [];
          const favsJson = await redis.get("ghost:favorite_stickers");
          if (favsJson) {
            try {
              favs = typeof favsJson === "string" ? JSON.parse(favsJson) : favsJson;
            } catch {}
          }
          if (!favs.some(item => item.file_id === s.file_id)) {
            let thumbId = s.file_id;
            if (s.is_animated && s.thumbnail) {
              thumbId = s.thumbnail.file_id;
            }
            favs.push({
              file_id: s.file_id,
              emoji: s.emoji || "",
              is_video: s.is_video || false,
              is_animated: s.is_animated || false,
              imageUrl: `/api/sticker-image?fileId=${thumbId}`,
              rawUrl: `/api/sticker-image?fileId=${s.file_id}`
            });
            await redis.set("ghost:favorite_stickers", JSON.stringify(favs));
            await sendMsg(botToken, chatId, "⭐ Added sticker to Favorites pack!");
          } else {
            await sendMsg(botToken, chatId, "⭐ Sticker is already in Favorites!");
          }
        } else {
          await sendMsg(botToken, chatId, "❌ Usage:\n• Reply to a sticker with `/addss` to favorite it\n• Send `/addss <pack_link_or_name>` to register a pack", true);
        }
        return new Response("OK");
      }
      
      let packName = rawArg;
      if (packName.includes("addstickers/")) {
        packName = packName.split("addstickers/")[1].split("?")[0].trim();
      }
      // Clean pack name (strip trailing slashes, etc)
      packName = packName.replace(/\/+$/, "").trim();

      const testRes = await fetch(`https://api.telegram.org/bot${botToken}/getStickerSet?name=${packName}`);
      const testData = await testRes.json();
      if (!testData.ok) {
        await sendMsg(botToken, chatId, `❌ Sticker pack "${packName}" not found or invalid.`);
        return new Response("OK");
      }

      const packsJson = await redis.get<string>("ghost:sticker_packs");
      let packs: string[] = [];
      if (packsJson) {
        try {
          packs = typeof packsJson === "string" ? JSON.parse(packsJson) : packsJson;
        } catch {
          packs = [];
        }
      }
      if (!packs.includes(packName)) {
        packs.push(packName);
        await redis.set("ghost:sticker_packs", JSON.stringify(packs));
        await redis.del(`ghost:stickerset:${packName}`);
      }
      await sendMsg(botToken, chatId, `✅ Added sticker pack: *${testData.result.title}* (${packName})`, true);
      return new Response("OK");
    }

    if (command === "/delss") {
      const rawArg = commandArg;
      if (!rawArg) {
        // Check if it is a reply to a sticker
        if (update.message.reply_to_message?.sticker) {
          const s = update.message.reply_to_message.sticker;
          let favs: any[] = [];
          const favsJson = await redis.get("ghost:favorite_stickers");
          if (favsJson) {
            try {
              favs = typeof favsJson === "string" ? JSON.parse(favsJson) : favsJson;
            } catch {}
          }
          const filtered = favs.filter(item => item.file_id !== s.file_id);
          await redis.set("ghost:favorite_stickers", JSON.stringify(filtered));
          await sendMsg(botToken, chatId, "🗑 Removed sticker from Favorites pack!");
        } else {
          await sendMsg(botToken, chatId, "❌ Usage:\n• Reply to a sticker with `/delss` to unfavorite it\n• Send `/delss <pack_link_or_name>` to delete a pack", true);
        }
        return new Response("OK");
      }

      let packName = rawArg;
      if (packName.includes("addstickers/")) {
        packName = packName.split("addstickers/")[1].split("?")[0].trim();
      }
      // Clean pack name (strip trailing slashes, etc)
      packName = packName.replace(/\/+$/, "").trim();

      const packsJson = await redis.get<string>("ghost:sticker_packs");
      let packs: string[] = [];
      if (packsJson) {
        try {
          packs = typeof packsJson === "string" ? JSON.parse(packsJson) : packsJson;
        } catch {
          packs = [];
        }
      }
      if (packs.includes(packName)) {
        packs = packs.filter(p => p !== packName);
        await redis.set("ghost:sticker_packs", JSON.stringify(packs));
        await redis.del(`ghost:stickerset:${packName}`);
        await sendMsg(botToken, chatId, `✅ Removed sticker pack: ${packName}`);
      } else {
        await sendMsg(botToken, chatId, `❌ Sticker pack "${packName}" is not registered.`);
      }
      return new Response("OK");
    }

    if (command === "/listss" || command === "/packs") {
      const packsJson = await redis.get<string>("ghost:sticker_packs");
      let packs: string[] = [];
      if (packsJson) {
        try {
          packs = typeof packsJson === "string" ? JSON.parse(packsJson) : packsJson;
        } catch {
          packs = [];
        }
      }
      if (packs.length === 0) {
        await sendMsg(botToken, chatId, "📦 No custom sticker packs registered. Use `/addss <link>` to add one.", true);
      } else {
        await sendMsg(botToken, chatId, "📦 *Registered Sticker Packs*:\n" + packs.map((p, i) => `${i+1}. \`${p}\``).join("\n"), true);
      }
      return new Response("OK");
    }

    // ── Normal admin message → forward to user ──
    const active = await redis.get("ghost:active");
    const sessionId = parseRedisJson(active)?.sessionId;
    if (!sessionId) {
      console.log("[webhook] No active session — dropping message");
      return new Response("OK");
    }
    console.log(`[webhook] Forwarding admin message to session ${sessionId}`);

    const { voice, audio, sticker, document } = update.message;
    let imageUrl = null;
    let audioUrl = null;
    let content = text || caption || "";
    let isSticker = false;
    let stickerEmoji = "";

    // Photo
    if (photo?.length > 0) {
      const fileId = photo[photo.length - 1].file_id;
      const fileRes = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${fileId}`);
      const fileData = await fileRes.json();
      if (fileData.ok) imageUrl = `https://api.telegram.org/file/bot${botToken}/${fileData.result.file_path}`;
    }

    // Sticker
    if (sticker) {
      isSticker = true;
      stickerEmoji = sticker.emoji || "";
      const appUrl = new URL(req.url).origin;
      imageUrl = `${appUrl}/api/sticker-image?fileId=${sticker.file_id}${sticker.is_video ? "&ext=.webm" : ""}`;
    }

    // Document (like Gboard Emoji Kitchen WebP stickers)
    if (document && (document.mime_type?.startsWith("image/") || document.mime_type === "image/webp" || document.file_name?.endsWith(".webp"))) {
      isSticker = true;
      const appUrl = new URL(req.url).origin;
      imageUrl = `${appUrl}/api/sticker-image?fileId=${document.file_id}`;
    }

    // Voice / audio from admin → proxy through our API to avoid CORS
    if (voice || audio) {
      const fileId = (voice || audio).file_id;
      const fileRes = await fetch(`https://api.telegram.org/bot${botToken}/getFile?file_id=${fileId}`);
      const fileData = await fileRes.json();
      if (fileData.ok) {
        const tgFileUrl = `https://api.telegram.org/file/bot${botToken}/${fileData.result.file_path}`;
        // Wrap in our proxy so browser can load without CORS issues
        const appUrl = new URL(req.url).origin;
        audioUrl = `${appUrl}/api/audio-proxy?url=${encodeURIComponent(tgFileUrl)}`;
      }
    }

    if (!content && !imageUrl && !audioUrl) return new Response("OK");

    // Resolve reply-to
    let replyTo = undefined;
    if (update.message.reply_to_message) {
      const rid = update.message.reply_to_message.message_id;
      const mapStr = await redis.get(`ghost:tgmap:${sessionId}:${rid}`);
      if (mapStr) {
        const map = typeof mapStr === "string" ? JSON.parse(mapStr) : mapStr;
        replyTo = { id: map.webId, content: map.content, sender: map.sender === "admin" ? "ai" : "user" };
      }
    }

    const webMsgId = crypto.randomUUID();
    await pushReply(sessionId, {
      id: webMsgId, sender: "admin", content, imageUrl, audioUrl, isSticker, stickerEmoji, timestamp: Date.now(), replyTo,
    });

    // Store ID mapping
    if (tgMsgId) {
      await redis.set(`ghost:tgmap:${sessionId}:${tgMsgId}`,
        JSON.stringify({ webId: webMsgId, content: content || (audioUrl ? "[Voice]" : isSticker ? "[Sticker]" : "[Image]"), sender: "admin" }), { ex: 3600 });
      await redis.set(`ghost:webmap:${sessionId}:${webMsgId}`, tgMsgId, { ex: 3600 });
    }

    return new Response("OK");
  } catch (err) {
    console.error("Webhook error:", err);
    return new Response("Error", { status: 500 });
  }
}

async function pushReply(sessionId: string, data: object) {
  const payload = JSON.stringify({ id: crypto.randomUUID(), timestamp: Date.now(), ...data });
  await redis.rpush(`ghost:replies:${sessionId}`, payload);
  await redis.expire(`ghost:replies:${sessionId}`, 600);
  console.log(`[webhook] Pushed reply to ghost:replies:${sessionId}`);
}

async function answerCb(token: string, queryId: string, text?: string) {
  return fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ callback_query_id: queryId, ...(text ? { text } : {}) }),
  });
}

async function sendMsg(token: string, chatId: number | string, text: string, isMarkdown = false) {
  return fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      ...(isMarkdown ? { parse_mode: "Markdown" } : {}),
    }),
  });
}

async function sendWithButtons(token: string, chatId: number | string, text: string, buttons: any[][]) {
  return fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId, text, parse_mode: "Markdown",
      reply_markup: { inline_keyboard: buttons },
    }),
  });
}

async function editMsg(token: string, chatId: number | string, msgId: number, text: string, buttons?: any[][]) {
  return fetch(`https://api.telegram.org/bot${token}/editMessageText`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      message_id: msgId,
      text,
      parse_mode: "Markdown",
      ...(buttons ? { reply_markup: { inline_keyboard: buttons } } : {}),
    }),
  });
}

async function delMsg(token: string, chatId: number | string, msgId: number) {
  return fetch(`https://api.telegram.org/bot${token}/deleteMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, message_id: msgId }),
  });
}

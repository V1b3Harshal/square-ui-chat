const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-main.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Dispatch on room messages load
const targetLoad = `          setMessages(mapped);
        }
      } catch (err) {`;
const replacementLoad = `          setMessages(mapped);
          window.dispatchEvent(new Event("ghost:messages_changed"));
        }
      } catch (err) {`;

if (content.includes(targetLoad)) {
  content = content.replace(targetLoad, replacementLoad);
  console.log("Load messages dispatch added!");
} else {
  console.error("targetLoad not found!");
}

// 2. Dispatch on realtime insert
const targetInsert = `            return [...prev, mapped];
          });
        }
      )
      .on(
        "postgres_changes"`;

const replacementInsert = `            window.dispatchEvent(new Event("ghost:messages_changed"));
            return [...prev, mapped];
          });
        }
      )
      .on(
        "postgres_changes"`;

if (content.includes(targetInsert)) {
  content = content.replace(targetInsert, replacementInsert);
  console.log("Realtime insert dispatch added!");
} else {
  console.error("targetInsert not found!");
}

// 3. Dispatch on realtime update
const targetUpdate = `            return prev.map((m) => m.id === mapped.id ? mapped : m);
          });
        }
      )
      .on(
        "postgres_changes"`;

const replacementUpdate = `            window.dispatchEvent(new Event("ghost:messages_changed"));
            return prev.map((m) => m.id === mapped.id ? mapped : m);
          });
        }
      )
      .on(
        "postgres_changes"`;

if (content.includes(targetUpdate)) {
  content = content.replace(targetUpdate, replacementUpdate);
  console.log("Realtime update dispatch added!");
} else {
  console.error("targetUpdate not found!");
}

// 4. Dispatch on realtime delete
const targetDelete = `          setMessages((prev) => prev.filter((m) => m.id !== deletedId));
        }
      )
      .subscribe();`;

const replacementDelete = `          setMessages((prev) => prev.filter((m) => m.id !== deletedId));
          window.dispatchEvent(new Event("ghost:messages_changed"));
        }
      )
      .subscribe();`;

if (content.includes(targetDelete)) {
  content = content.replace(targetDelete, replacementDelete);
  console.log("Realtime delete dispatch added!");
} else {
  console.error("targetDelete not found!");
}

// 5. Dispatch inside mutation sends (handleSendMessage, handleVoiceSend, handleSendMedia)
// Let's search for setMessages((prev) => { const mapped = mapDbMessage(savedMsg); in handleSendMessage
const targetSendMsg = `      const mapped = mapDbMessage(savedMsg);
      setMessages((prev) => {
        const next = [...prev];
        const idx = next.findIndex((m) => m.id === localId);
        if (idx !== -1) {
          next[idx] = mapped;
        } else {
          next.push(mapped);
        }
        return next;
      });`;

const replacementSendMsg = `      const mapped = mapDbMessage(savedMsg);
      setMessages((prev) => {
        const next = [...prev];
        const idx = next.findIndex((m) => m.id === localId);
        if (idx !== -1) {
          next[idx] = mapped;
        } else {
          next.push(mapped);
        }
        return next;
      });
      window.dispatchEvent(new Event("ghost:messages_changed"));`;

if (content.includes(targetSendMsg)) {
  content = content.replace(targetSendMsg, replacementSendMsg);
  console.log("handleSendMessage dispatch added!");
} else {
  console.error("targetSendMsg not found!");
}

// Inside handleVoiceSend
const targetVoiceSend = `      // Replace optimistic message with actual db message (or filter out if already received via Realtime)
      setMessages((prev) => {
        const mapped = mapDbMessage(savedMsg, prev);
        if (prev.some((m) => m.id === mapped.id)) {
          return prev.filter((m) => m.id !== localId);
        }
        return prev.map((m) => m.id === localId ? mapped : m);
      });`;

const replacementVoiceSend = `      // Replace optimistic message with actual db message (or filter out if already received via Realtime)
      setMessages((prev) => {
        const mapped = mapDbMessage(savedMsg, prev);
        if (prev.some((m) => m.id === mapped.id)) {
          return prev.filter((m) => m.id !== localId);
        }
        return prev.map((m) => m.id === localId ? mapped : m);
      });
      window.dispatchEvent(new Event("ghost:messages_changed"));`;

if (content.includes(targetVoiceSend)) {
  content = content.replace(targetVoiceSend, replacementVoiceSend);
  console.log("handleVoiceSend dispatch added!");
} else {
  console.error("targetVoiceSend not found!");
}

// Inside handleSendMedia
const targetMediaSend = `      const res = await fetch("/api/chat/messages", {
        method: "POST",
        headers,
        body: JSON.stringify({
          conversationId,
          content: caption || null,
          type,
          fileUrl,
          replyToId: replyTo?.id || null,
          viewOnce: viewOnce || false,
          payload: { fileId, expiresIn }
        })
      });

      if (!res.ok) throw new Error("Media send failed");
      const savedMsg = await res.json();

      const mapped = mapDbMessage(savedMsg);
      setMessages((prev) => {
        const next = [...prev];
        const idx = next.findIndex((m) => m.id === localId);
        if (idx !== -1) {
          next[idx] = mapped;
        } else {
          next.push(mapped);
        }
        return next;
      });`;

const replacementMediaSend = `      const res = await fetch("/api/chat/messages", {
        method: "POST",
        headers,
        body: JSON.stringify({
          conversationId,
          content: caption || null,
          type,
          fileUrl,
          replyToId: replyTo?.id || null,
          viewOnce: viewOnce || false,
          payload: { fileId, expiresIn }
        })
      });

      if (!res.ok) throw new Error("Media send failed");
      const savedMsg = await res.json();

      const mapped = mapDbMessage(savedMsg);
      setMessages((prev) => {
        const next = [...prev];
        const idx = next.findIndex((m) => m.id === localId);
        if (idx !== -1) {
          next[idx] = mapped;
        } else {
          next.push(mapped);
        }
        return next;
      });
      window.dispatchEvent(new Event("ghost:messages_changed"));`;

if (content.includes(targetMediaSend)) {
  content = content.replace(targetMediaSend, replacementMediaSend);
  console.log("handleSendMedia dispatch added!");
} else {
  console.error("targetMediaSend not found!");
}

// Inside deleteMessage
const targetDeleteMsg = `        setMessages((prev) => prev.filter((m) => m.id !== messageId));
      }
    } catch (err) {`;

const replacementDeleteMsg = `        setMessages((prev) => prev.filter((m) => m.id !== messageId));
        window.dispatchEvent(new Event("ghost:messages_changed"));
      }
    } catch (err) {`;

if (content.includes(targetDeleteMsg)) {
  content = content.replace(targetDeleteMsg, replacementDeleteMsg);
  console.log("deleteMessage dispatch added!");
} else {
  console.error("targetDeleteMsg not found!");
}

// Inside editMessage
const targetEditMsg = `        setMessages((prev) => prev.map((m) => m.id === messageId ? mapDbMessage(updated) : m));
      }
    } catch (err) {`;

const replacementEditMsg = `        setMessages((prev) => prev.map((m) => m.id === messageId ? mapDbMessage(updated) : m));
        window.dispatchEvent(new Event("ghost:messages_changed"));
      }
    } catch (err) {`;

if (content.includes(targetEditMsg)) {
  content = content.replace(targetEditMsg, replacementEditMsg);
  console.log("editMessage dispatch added!");
} else {
  console.error("targetEditMsg not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-main.tsx dispatch updates done!");

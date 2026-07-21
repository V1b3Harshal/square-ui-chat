const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Remove Sticker & StickerSet interfaces
const targetInterfaces = `interface Sticker {
  file_id: string;
  emoji: string;
  is_video: boolean;
  is_animated: boolean;
  imageUrl: string;
  rawUrl: string;
}

interface StickerSet {
  name: string;
  title: string;
  is_video: boolean;
  is_animated: boolean;
  stickers: Sticker[];
}`;

if (content.includes(targetInterfaces)) {
  content = content.replace(targetInterfaces, '');
  console.log("Sticker interfaces removed!");
} else {
  console.error("Target interfaces not found!");
}

// 2. Remove states related to stickers
const targetStates = `  // Sticker pack states
  const [showStickerMenu, setShowStickerMenu] = useState(false);
  const [pickerTab, setPickerTab] = useState<"emojis" | "stickers">("stickers");
  const [stickerSets, setStickerSets] = useState<StickerSet[]>([]);
  const [activeSetIndex, setActiveSetIndex] = useState(0);
  const [loadingStickers, setLoadingStickers] = useState(false);
  const [recentStickers, setRecentStickers] = useState<Sticker[]>([]);`;

const replacementStates = `  // Sticker pack states
  const [showStickerMenu, setShowStickerMenu] = useState(false);`;

if (content.includes(targetStates)) {
  content = content.replace(targetStates, replacementStates);
  console.log("Sticker states removed!");
} else {
  console.error("Target states not found!");
}

// 3. Remove useEffect for recent stickers
const targetRecentStickersEffect = `  // Load recently used stickers from local storage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("ghost:recent_stickers");
      if (saved) {
        setRecentStickers(JSON.parse(saved));
      }
    } catch {}
  }, []);`;

if (content.includes(targetRecentStickersEffect)) {
  content = content.replace(targetRecentStickersEffect, '');
  console.log("Recent stickers mount effect removed!");
} else {
  console.error("Target recent stickers mount effect not found!");
}

// 4. Remove trackRecentSticker, memoizedStickerSets, and API fetch effects
const targetStickersCore = `  // Track sticker as recently used when sent
  const trackRecentSticker = useCallback((fileId: string, rawUrl: string, imageUrl: string, isVideo?: boolean) => {
    setRecentStickers(prev => {
      const filtered = prev.filter(s => s.file_id !== fileId);
      const updated: Sticker[] = [
        { 
          file_id: fileId, 
          rawUrl, 
          imageUrl, 
          is_video: isVideo || false,
          is_animated: false,
          emoji: ""
        },
        ...filtered
      ].slice(0, 16);
      try {
        localStorage.setItem("ghost:recent_stickers", JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }, []);

  // Compute sticker sets dynamically to inject recent stickers
  const memoizedStickerSets = useMemo(() => {
    return stickerSets.map(set => {
      if (set.name === "favorites") {
        return {
          ...set,
          title: "Recent",
          stickers: recentStickers.length > 0 
            ? [...recentStickers, ...set.stickers.filter(s => !recentStickers.some(r => r.file_id === s.file_id))]
            : set.stickers
        };
      }
      return set;
    });
  }, [stickerSets, recentStickers]);

  // Load stickers pack list on mount
  useEffect(() => {
    if (onSendSticker && stickerSets.length === 0) {
      setLoadingStickers(true);
      fetch("/api/stickers")
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            // Filter out default packs like "zooit" or "linefriends"
            const filtered = data.filter(set => 
              set.name !== "zooit" && 
              set.name !== "linefriends" && 
              set.name !== "line_friends" &&
              !set.name.toLowerCase().includes("zoo") &&
              !set.name.toLowerCase().includes("line")
            );
            setStickerSets(filtered);
          }
        })
        .catch(err => console.error("Failed to load stickers", err))
        .finally(() => setLoadingStickers(false));
    }
  }, [onSendSticker, stickerSets.length]);`;

if (content.includes(targetStickersCore)) {
  content = content.replace(targetStickersCore, '');
  console.log("Stickers core helpers removed!");
} else {
  console.error("Target stickers core helpers not found!");
}

// 5. Remove silently refresh sticker packs effect
const targetRefreshEffect = `  // Silently refresh sticker packs in background when picker menu is opened
  useEffect(() => {
    if (showStickerMenu && onSendSticker) {
      const refresh = () => {
        fetch("/api/stickers")
          .then(res => res.json())
          .then(data => {
            if (Array.isArray(data)) {
              const filtered = data.filter(set => 
                set.name !== "zooit" && 
                set.name !== "linefriends" && 
                set.name !== "line_friends" &&
                !set.name.toLowerCase().includes("zoo") &&
                !set.name.toLowerCase().includes("line")
              );
              // Avoid setting state and causing re-renders if no changes are detected
              setStickerSets(prev => {
                if (JSON.stringify(prev) !== JSON.stringify(filtered)) {
                  return filtered;
                }
                return prev;
              });
            }
          })
          .catch(err => console.error("Failed to refresh stickers in background", err));
      };

      refresh();
      const interval = setInterval(refresh, 3000);
      return () => clearInterval(interval);
    }
  }, [showStickerMenu, onSendSticker]);`;

if (content.includes(targetRefreshEffect)) {
  content = content.replace(targetRefreshEffect, '');
  console.log("Stickers background refresh effect removed!");
} else {
  console.error("Target stickers background refresh effect not found!");
}

// 6. Simplify handleStickerClick to be a no-op toggle
const targetStickerClick = `  const handleStickerClick = (imgUrl: string) => {
    let idx = stickerSets.findIndex(set =>
      set.stickers.some(st => st.imageUrl === imgUrl || st.rawUrl === imgUrl)
    );
    // Fallback to favorites/recent pack if unrecognized
    if (idx === -1) {
      idx = stickerSets.findIndex(set => set.name === "favorites");
    }
    setPickerTab("stickers");
    if (idx !== -1) {
      setActiveSetIndex(idx);
    } else if (stickerSets.length > 0) {
      setActiveSetIndex(0);
    }
    setShowStickerMenu(true);
  };`;

const replacementStickerClick = `  const handleStickerClick = (imgUrl: string) => {
    setShowStickerMenu(true);
  };`;

if (content.includes(targetStickerClick)) {
  content = content.replace(targetStickerClick, replacementStickerClick);
  console.log("handleStickerClick simplified!");
} else {
  console.error("Target handleStickerClick not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Remnant cleanups complete!");

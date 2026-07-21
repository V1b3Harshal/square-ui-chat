const fs = require('fs');
const path = require('path');

const viewPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx';
let content = fs.readFileSync(viewPath, 'utf8');

// Normalize line endings to LF
content = content.replace(/\r\n/g, '\n');

const targetBlock = `export function ChatConversationView({
  messages,
  message,
  onMessageChange,
  onSend,
  onSendSticker,
  onVoiceSend,
  onReset,
  imageUrl,
  onImageChange,
  onReaction,
  onExpire,
  timerEndsAt,
  adminLastSeen,
  killedReason,
  onMenuClick,
  statusInfo,
  statusMsgCount = 0,
  onInitiateCall,
  recipient,
  onDeleteMessage,
  onEditInitiated,
  onForwardInitiated,
  onSelectInitiated,
  isMultiSelectMode,
  selectedMessageIds,
  onToggleSelect,
  editingMessage,
  onCancelEdit,
  onEditSubmit,
  onBulkDelete,
  onBulkForward,
  onCancelMultiSelect,
  onDeleteChat,,
  currentUser,
  onDeleteChat
}: ChatConversationViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);  // gallery only (desktop)
  const cameraVideoRef = useRef<HTMLVideoElement | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messageRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [showAttachMenu, setShowAttachMenu] = useState(false);`;

const replacementBlock = `export function ChatConversationView({
  messages,
  message,
  onMessageChange,
  onSend,
  onSendSticker,
  onVoiceSend,
  onReset,
  imageUrl,
  onImageChange,
  onReaction,
  onExpire,
  timerEndsAt,
  adminLastSeen,
  killedReason,
  onMenuClick,
  statusInfo,
  statusMsgCount = 0,
  onInitiateCall,
  recipient,
  onDeleteMessage,
  onEditInitiated,
  onForwardInitiated,
  onSelectInitiated,
  isMultiSelectMode,
  selectedMessageIds,
  onToggleSelect,
  editingMessage,
  onCancelEdit,
  onEditSubmit,
  onBulkDelete,
  onBulkForward,
  onCancelMultiSelect,
  currentUser,
  onDeleteChat
}: ChatConversationViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);  // gallery only (desktop)
  const cameraVideoRef = useRef<HTMLVideoElement | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messageRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [showAttachMenu, setShowAttachMenu] = useState(false);

  // Persisted block/mute states per recipient
  const [isMuted, setIsMuted] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [showMobileContactInfo, setShowMobileContactInfo] = useState(false);

  useEffect(() => {
    if (!recipient?.id) return;
    try {
      const mutedKey = 'muted_users';
      const mutedStr = localStorage.getItem(mutedKey);
      const mutedList = mutedStr ? JSON.parse(mutedStr) : [];
      setIsMuted(mutedList.includes(recipient.id));
    } catch (e) {
      console.error(e);
    }
    try {
      const blockedKey = 'blocked_users';
      const blockedStr = localStorage.getItem(blockedKey);
      const blockedList = blockedStr ? JSON.parse(blockedStr) : [];
      setIsBlocked(blockedList.includes(recipient.id));
    } catch (e) {
      console.error(e);
    }
  }, [recipient?.id]);

  const handleToggleMute = () => {
    try {
      const mutedKey = 'muted_users';
      const mutedStr = localStorage.getItem(mutedKey);
      const mutedList = mutedStr ? JSON.parse(mutedStr) : [];
      let updatedList = [];
      if (isMuted) {
        updatedList = mutedList.filter(id => id !== recipient.id);
        setIsMuted(false);
      } else {
        updatedList = [...mutedList, recipient.id];
        setIsMuted(true);
      }
      localStorage.setItem(mutedKey, JSON.stringify(updatedList));
      setShowActionMenu(false);
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleBlock = () => {
    try {
      const blockedKey = 'blocked_users';
      const blockedStr = localStorage.getItem(blockedKey);
      const blockedList = blockedStr ? JSON.parse(blockedStr) : [];
      let updatedList = [];
      if (isBlocked) {
        updatedList = blockedList.filter(id => id !== recipient.id);
        setIsBlocked(false);
      } else {
        updatedList = [...blockedList, recipient.id];
        setIsBlocked(true);
      }
      localStorage.setItem(blockedKey, JSON.stringify(updatedList));
      setShowActionMenu(false);
    } catch (e) {
      console.error(e);
    }
  };`;

const normTarget = targetBlock.replace(/\r\n/g, '\n');
const normReplacement = replacementBlock.replace(/\r\n/g, '\n');

if (content.includes(normTarget)) {
  content = content.replace(normTarget, normReplacement);
  fs.writeFileSync(viewPath, content.replace(/\n/g, '\r\n'), 'utf8');
  console.log("Destructure and states cleanly updated!");
} else {
  console.error("Could not find the destructure target block!");
}

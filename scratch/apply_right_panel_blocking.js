const fs = require('fs');
const path = require('path');

const rightPanelPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-right-panel.tsx';
let content = fs.readFileSync(rightPanelPath, 'utf8').replace(/\r\n/g, '\n');

// 1. Update lucide-react imports to add UserPlus, UserMinus, Ban, UserCheck
content = content.replace(
  `  LogOut,\n  MessageSquare\n} from "lucide-react";`,
  `  LogOut,\n  MessageSquare,\n  UserPlus,\n  UserMinus,\n  Ban,\n  UserCheck\n} from "lucide-react";`
);

// 2. Add sessionToken to Props interface
content = content.replace(
  `  onStartChat?: (user: any) => void;`,
  `  onStartChat?: (user: any) => void;\n  sessionToken?: string | null;`
);

// Destructure sessionToken
content = content.replace(
  `  onLogout,\n  onStartChat\n}: ChatRightPanelProps) {`,
  `  onLogout,\n  onStartChat,\n  sessionToken\n}: ChatRightPanelProps) {`
);

// 3. Replace state declarations and useEffect hooks at start of component
const targetStateDeclarations = `  const [notificationsMuted, setNotificationsMuted] = useState(false);
  const [showMnemonic, setShowMnemonic] = useState(false);
  const [mnemonicText, setMnemonicText] = useState<string | null>(null);

  // Retrieve user's mnemonic from local storage if available
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedMnemonic = localStorage.getItem("ghost:mnemonic") || localStorage.getItem("sessionToken");
      if (savedMnemonic) {
        setMnemonicText(savedMnemonic);
      }
    }
  }, []);`;

const replacementStateDeclarations = `  const [notificationsMuted, setNotificationsMuted] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [isBlockedByRecipient, setIsBlockedByRecipient] = useState(false);
  const [isContact, setIsContact] = useState(false);
  const [showMnemonic, setShowMnemonic] = useState(false);
  const [mnemonicText, setMnemonicText] = useState<string | null>(null);

  // Synchronize contact and block states
  const loadRelationStates = async () => {
    if (!recipient?.id || !sessionToken) return;
    try {
      const blockRes = await fetch("/api/blocks", {
        headers: { Authorization: \`Bearer \${sessionToken}\` }
      });
      if (blockRes.ok) {
        const blockData = await blockRes.json();
        setIsBlocked((blockData.blockedIds || []).includes(recipient.id));
        setIsBlockedByRecipient((blockData.blockerIds || []).includes(recipient.id));
      }

      const contactRes = await fetch("/api/contacts", {
        headers: { Authorization: \`Bearer \${sessionToken}\` }
      });
      if (contactRes.ok) {
        const contactData = await contactRes.json();
        setIsContact(contactData.some((u: any) => u.id === recipient.id));
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadRelationStates();

    // Muted check
    if (recipient?.id) {
      try {
        const mutedStr = localStorage.getItem("muted_users");
        const mutedList = mutedStr ? JSON.parse(mutedStr) : [];
        setNotificationsMuted(mutedList.includes(recipient.id));
      } catch {}
    }
  }, [recipient?.id, sessionToken]);

  // Retrieve user's mnemonic from local storage if available
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedMnemonic = localStorage.getItem("ghost:mnemonic") || localStorage.getItem("sessionToken");
      if (savedMnemonic) {
        setMnemonicText(savedMnemonic);
      }
    }
  }, []);

  const handleToggleMute = () => {
    if (!recipient?.id) return;
    try {
      const mutedKey = "muted_users";
      const mutedStr = localStorage.getItem(mutedKey);
      const mutedList = mutedStr ? JSON.parse(mutedStr) : [];
      let updatedList = [];
      if (notificationsMuted) {
        updatedList = mutedList.filter((id: string) => id !== recipient.id);
        setNotificationsMuted(false);
      } else {
        updatedList = [...mutedList, recipient.id];
        setNotificationsMuted(true);
      }
      localStorage.setItem(mutedKey, JSON.stringify(updatedList));
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleBlock = async () => {
    if (!recipient?.id || !sessionToken) return;
    try {
      const res = await fetch("/api/blocks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: \`Bearer \${sessionToken}\`
        },
        body: JSON.stringify({ targetId: recipient.id })
      });
      if (res.ok) {
        const data = await res.json();
        setIsBlocked(data.blocked);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleContact = async () => {
    if (!recipient?.id || !sessionToken) return;
    try {
      if (isContact) {
        const res = await fetch(\`/api/contacts?contactId=\${recipient.id}\`, {
          method: "DELETE",
          headers: { Authorization: \`Bearer \${sessionToken}\` }
        });
        if (res.ok) setIsContact(false);
      } else {
        const res = await fetch("/api/contacts", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: \`Bearer \${sessionToken}\`
          },
          body: JSON.stringify({ contactId: recipient.id })
        });
        if (res.ok) setIsContact(true);
      }
    } catch (e) {
      console.error(e);
    }
  };`;

content = content.replace(targetStateDeclarations, replacementStateDeclarations);

// 4. Stretch Avatar checks inside card header
content = content.replace(
  `{recipient.pfpUrl ? (
                  <AvatarImage src={recipient.pfpUrl} alt={recipient.name} />
                ) : null}`,
  `{(recipient.pfpUrl && !isBlockedByRecipient) ? (
                  <AvatarImage src={recipient.pfpUrl} alt={recipient.name} />
                ) : null}`
);

// Enforce Offline state details check if blocked
content = content.replace(
  `<h3 className="font-bold text-base text-foreground leading-tight">{recipient.name}</h3>
              <span className="text-xs text-muted-foreground font-medium mt-0.5">@{recipient.username}</span>`,
  `<h3 className="font-bold text-base text-foreground leading-tight">{recipient.name}</h3>
              <span className="text-xs text-muted-foreground font-medium mt-0.5">
                {isBlockedByRecipient ? "Offline" : \`@\${recipient.username}\`}
              </span>`
);

// Hide role if blocked
content = content.replace(
  `              {recipient.role && (
                <span className="mt-2 px-2.5 py-0.5 rounded-full text-[9px] font-bold bg-primary/10 text-primary uppercase tracking-wider">
                  {recipient.role}
                </span>
              )}`,
  `              {recipient.role && !isBlockedByRecipient && (
                <span className="mt-2 px-2.5 py-0.5 rounded-full text-[9px] font-bold bg-primary/10 text-primary uppercase tracking-wider">
                  {recipient.role}
                </span>
              )}`
);

// Bio check
content = content.replace(
  `{recipient.bio || "Hey there! I am using Hprime Messenger."}`,
  `{isBlockedByRecipient ? "Hey there! I am using Hprime Messenger." : (recipient.bio || "Hey there! I am using Hprime Messenger.")}`
);

// Hide Shared Media Gallery if blocked
content = content.replace(
  `              {sharedMedia.length === 0 ? (`,
  `              {isBlockedByRecipient ? (
                <div className="text-center py-6 text-[11px] text-muted-foreground italic bg-secondary/10 border border-dashed border-border/40 rounded-2xl">
                  No photos or voice notes shared.
                </div>
              ) : sharedMedia.length === 0 ? (`
);

// 5. Replace options card layout to support Contact toggle and Block toggle
const targetOptionsList = `            {/* Options List */}
            <div className="space-y-1">
              <button 
                onClick={() => setNotificationsMuted(!notificationsMuted)}
                className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-secondary/40 text-left transition-colors text-xs font-semibold text-foreground"
              >
                <div className="flex items-center gap-2.5">
                  {notificationsMuted ? <BellOff className="size-4 text-muted-foreground" /> : <Bell className="size-4 text-primary" />}
                  <span>Mute Notifications</span>
                </div>
                <div className="size-3.5 rounded-full border border-border flex items-center justify-center p-0.5">
                  {notificationsMuted && <div className="size-full rounded-full bg-primary" />}
                </div>
              </button>
            </div>`;

const replacementOptionsList = `            {/* Options List */}
            <div className="space-y-1.5">
              {/* Add/Remove Contact */}
              {sessionToken && !isBlockedByRecipient && (
                <button 
                  onClick={handleToggleContact}
                  className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-secondary/40 text-left transition-colors text-xs font-semibold text-foreground"
                >
                  <div className="flex items-center gap-2.5">
                    {isContact ? (
                      <>
                        <UserMinus className="size-4 text-destructive" />
                        <span>Remove Contact</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="size-4 text-emerald-500" />
                        <span>Add to Contacts</span>
                      </>
                    )}
                  </div>
                  <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                    {isContact ? "Saved" : "Add"}
                  </div>
                </button>
              )}

              {/* Mute Notifications */}
              <button 
                onClick={handleToggleMute}
                className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-secondary/40 text-left transition-colors text-xs font-semibold text-foreground"
              >
                <div className="flex items-center gap-2.5">
                  {notificationsMuted ? <BellOff className="size-4 text-amber-500" /> : <Bell className="size-4 text-muted-foreground" />}
                  <span>Mute Notifications</span>
                </div>
                <div className="size-3.5 rounded-full border border-border flex items-center justify-center p-0.5">
                  {notificationsMuted && <div className="size-full rounded-full bg-primary" />}
                </div>
              </button>

              {/* Block/Unblock Contact */}
              <button 
                onClick={handleToggleBlock}
                className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-secondary/40 text-left transition-colors text-xs font-semibold text-foreground"
              >
                <div className="flex items-center gap-2.5">
                  {isBlocked ? (
                    <>
                      <UserCheck className="size-4 text-emerald-500" />
                      <span>Unblock Contact</span>
                    </>
                  ) : (
                    <>
                      <Ban className="size-4 text-destructive" />
                      <span>Block Contact</span>
                    </>
                  )}
                </div>
                <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                  {isBlocked ? "Blocked" : "Block"}
                </div>
              </button>
            </div>`;

if (content.includes(targetOptionsList)) {
  content = content.replace(targetOptionsList, replacementOptionsList);
  console.log("Options List successfully updated in ChatRightPanel.");
} else {
  console.error("Target Options List in ChatRightPanel not found!");
}

fs.writeFileSync(rightPanelPath, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Successfully overhaled chat-right-panel.tsx blocking and contacts!");

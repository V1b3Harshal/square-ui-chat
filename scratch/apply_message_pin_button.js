const fs = require('fs');
const path = require('path');

const msgPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-message.tsx';
let content = fs.readFileSync(msgPath, 'utf8').replace(/\r\n/g, '\n');

// 1. Update Imports
content = content.replace(
  'Pencil, Copy, Share2 } from "lucide-react";',
  'Pencil, Copy, Share2, Pin } from "lucide-react";'
);

// 2. Update Props Interface
content = content.replace(
  '  onDeleteMessage?: (id: string) => void;',
  '  onDeleteMessage?: (id: string) => void;\n  onPinMessage?: (m: Message) => void;'
);

// 3. Update destructuring parameters list
content = content.replace(
  '  onDeleteMessage,\n  onEditInitiated,',
  '  onDeleteMessage,\n  onPinMessage,\n  onEditInitiated,'
);

// 4. Inject desktop pin action
const targetDesktopDelete = `          {/* Delete */}
          {onDeleteMessage && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteMessage(message.id);
              }}
              className="p-1 rounded-full hover:bg-destructive/15 text-muted-foreground hover:text-destructive transition-colors"
              title="Delete"
            >
              <Trash2 className="size-3.5" />
            </button>
          )}`;

const replacementDesktopDelete = `          {/* Pin message */}
          {onPinMessage && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onPinMessage(message);
              }}
              className="p-1 rounded-full hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
              title="Pin message"
            >
              <Pin className="size-3.5 rotate-45" />
            </button>
          )}

          {/* Delete */}
          {onDeleteMessage && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteMessage(message.id);
              }}
              className="p-1 rounded-full hover:bg-destructive/15 text-muted-foreground hover:text-destructive transition-colors"
              title="Delete"
            >
              <Trash2 className="size-3.5" />
            </button>
          )}`;

content = content.replace(targetDesktopDelete, replacementDesktopDelete);

// 5. Inject mobile pin action
const targetMobileDelete = `                    {onDeleteMessage && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteMessage(message.id);
                          setShowReactionMenu(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-medium hover:bg-destructive/10 hover:text-destructive text-left transition-colors text-destructive"
                      >
                        <Trash2 className="size-3.5 text-destructive" />
                        <span>Delete</span>
                      </button>
                    )}`;

const replacementMobileDelete = `                    {onPinMessage && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onPinMessage(message);
                          setShowReactionMenu(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-medium hover:bg-accent text-left transition-colors text-foreground"
                      >
                        <Pin className="size-3.5 text-muted-foreground rotate-45" />
                        <span>Pin Message</span>
                      </button>
                    )}

                    {onDeleteMessage && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteMessage(message.id);
                          setShowReactionMenu(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-medium hover:bg-destructive/10 hover:text-destructive text-left transition-colors text-destructive"
                      >
                        <Trash2 className="size-3.5 text-destructive" />
                        <span>Delete</span>
                      </button>
                    )}`;

content = content.replace(targetMobileDelete, replacementMobileDelete);

fs.writeFileSync(msgPath, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("chat-message.tsx successfully updated with Pinned Message controls!");

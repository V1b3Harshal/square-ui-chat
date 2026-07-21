const fs = require('fs');
const path = require('path');

const viewPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx';
let content = fs.readFileSync(viewPath, 'utf8').replace(/\r\n/g, '\n');

// 1. Update Props Interface
content = content.replace(
  '  onDeleteChat?: () => void;',
  '  onDeleteChat?: (deleteForBoth: boolean) => void;\n  onClearChat?: () => void;'
);

// 2. Update destructured parameters list
content = content.replace(
  '  onDeleteChat,\n  onViewProfile,',
  '  onDeleteChat,\n  onClearChat,\n  onViewProfile,'
);

// 3. Declare new states
const targetStatesDecl = `  const [showActionMenu, setShowActionMenu] = useState(false);`;
const replacementStatesDecl = `  const [showActionMenu, setShowActionMenu] = useState(false);\n  const [showDeleteModal, setShowDeleteModal] = useState(false);\n  const [deleteForBothChecked, setDeleteForBothChecked] = useState(false);`;

content = content.replace(targetStatesDecl, replacementStatesDecl);

// 4. Update the Clear/Delete buttons inside three-dot dropdown
const targetDropdownButtons = `                  <div className="h-px bg-border/40 my-1" />

                  {/* Clear/Delete Chat */}
                  <button
                    onClick={() => {
                      setShowActionMenu(false);
                      if (onDeleteChat) onDeleteChat();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-destructive hover:bg-destructive/10 rounded-xl text-left transition-colors"
                  >
                    <Trash2 className="size-3.5 shrink-0" />
                    Delete Chat
                  </button>`;

const replacementDropdownButtons = `                  <div className="h-px bg-border/40 my-1" />

                  {/* Clear History */}
                  <button
                    onClick={() => {
                      setShowActionMenu(false);
                      if (onClearChat && confirm("Clear all messages in this chat history? This cannot be undone.")) {
                        onClearChat();
                      }
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-destructive hover:bg-destructive/10 rounded-xl text-left transition-colors"
                  >
                    <Trash2 className="size-3.5 shrink-0" />
                    Clear History
                  </button>

                  {/* Delete Chat */}
                  <button
                    onClick={() => {
                      setShowActionMenu(false);
                      setDeleteForBothChecked(false);
                      setShowDeleteModal(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-destructive hover:bg-destructive/10 rounded-xl text-left transition-colors"
                  >
                    <Trash2 className="size-3.5 shrink-0" />
                    Delete Chat
                  </button>`;

content = content.replace(targetDropdownButtons, replacementDropdownButtons);

// 5. Append the Delete Confirmation Modal markup right before the final closing div tag
const targetEnding = `    </div>\n  );\n}`;
const replacementEnding = `      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[999] flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setShowDeleteModal(false)}>
          <div className="bg-popover border border-border/20 shadow-2xl rounded-3xl w-full max-w-[400px] overflow-hidden flex flex-col p-6 space-y-4 animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-bold text-base text-foreground flex items-center gap-2">
              <Trash2 className="size-5 text-destructive" />
              Delete Chat
            </h3>
            
            <p className="text-xs text-muted-foreground leading-relaxed">
              Are you sure you want to delete the conversation with <strong className="text-foreground">{recipient.name}</strong>? This will remove the chat from your chat list.
            </p>

            <label className="flex items-center gap-2.5 cursor-pointer p-1 rounded-lg hover:bg-secondary/40 select-none">
              <input
                type="checkbox"
                checked={deleteForBothChecked}
                onChange={(e) => setDeleteForBothChecked(e.target.checked)}
                className="rounded border-border text-primary focus:ring-primary size-4"
              />
              <span className="text-xs font-semibold text-foreground">
                Also delete for {recipient.name}
              </span>
            </label>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-secondary hover:bg-muted text-foreground transition-all active:scale-95"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  if (onDeleteChat) {
                    onDeleteChat(deleteForBothChecked);
                  }
                }}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-destructive text-white hover:bg-destructive/90 transition-all active:scale-95"
              >
                Delete Chat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );\n}`;

if (content.includes(targetEnding)) {
  content = content.replace(targetEnding, replacementEnding);
  fs.writeFileSync(viewPath, content.replace(/\n/g, '\r\n'), 'utf8');
  console.log("chat-conversation-view.tsx successfully updated with delete modal and actions!");
} else {
  console.error("Ending anchor for modal insertion not found!");
}

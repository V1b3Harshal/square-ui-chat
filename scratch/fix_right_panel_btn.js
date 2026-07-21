const fs = require('fs');
const path = require('path');

const rightPanelPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-right-panel.tsx';
let rightPanelContent = fs.readFileSync(rightPanelPath, 'utf8').replace(/\r\n/g, '\n');

const targetUserInfoCard = `              <div className="mt-2.5 px-3 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary uppercase tracking-widest">
                {recipient.role}
              </div>
            </div>`;

const replacementUserInfoCard = `              <div className="mt-2.5 px-3 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary uppercase tracking-widest">
                {recipient.role}
              </div>
              {onStartChat && (
                <button
                  onClick={() => onStartChat(recipient)}
                  className="w-full py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/95 transition-all active:scale-[0.98] font-bold text-[11px] flex items-center justify-center gap-1.5 mt-3.5 shadow-sm"
                >
                  <MessageSquare className="size-3.5" />
                  Message
                </button>
              )}
            </div>`;

if (rightPanelContent.includes(targetUserInfoCard)) {
  rightPanelContent = rightPanelContent.replace(targetUserInfoCard, replacementUserInfoCard);
  fs.writeFileSync(rightPanelPath, rightPanelContent.replace(/\n/g, '\r\n'), 'utf8');
  console.log("Injected message button inside right panel card successfully!");
} else {
  console.error("Target user info card in right panel not found!");
}

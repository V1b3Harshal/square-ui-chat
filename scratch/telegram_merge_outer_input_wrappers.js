const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Replace the opening wrapper divs
const targetOpen = `      {/* ── Input area ── */}
      <div className="px-3 md:px-6 py-3 bg-transparent z-20 shrink-0">
        <div className="max-w-[640px] mx-auto relative">`;

const replacementOpen = `      {/* ── Input area ── */}
      <div className="w-full max-w-[640px] mx-auto px-3 md:px-6 py-3 bg-transparent z-20 shrink-0 relative">`;

if (content.includes(targetOpen)) {
  content = content.replace(targetOpen, replacementOpen);
  console.log("Opening wrapper divs flattened!");
} else {
  console.error("Target open wrapper divs not found!");
}

// 2. Replace the closing wrapper divs at the end of the input section
const targetClose = `              </div>
            </div>
            </>
          )}
          </div>
        </div>`;

const replacementClose = `              </div>
            </div>
            </>
          )}
        </div>`;

if (content.includes(targetClose)) {
  content = content.replace(targetClose, replacementClose);
  console.log("Closing wrapper divs flattened!");
} else {
  console.error("Target close wrapper divs not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Telegram outer input wrapper merge complete!");

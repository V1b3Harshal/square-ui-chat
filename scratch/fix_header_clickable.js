const fs = require('fs');
const path = require('path');

const viewPath = 'c:\\Users\\Administrator\\Desktop\\HprimeProject\\square-ui-chat\\components\\chat\\chat-conversation-view.tsx';
let viewContent = fs.readFileSync(viewPath, 'utf8');

const targetHeader = `          <Avatar className="size-9 border border-border shrink-0">
            {recipient.pfpUrl ? (
              <AvatarImage src={recipient.pfpUrl} alt={recipient.name} />
            ) : (
              <AvatarFallback className="bg-primary/10 text-primary font-bold text-sm uppercase">
                {recipient.name.slice(0, 2)}
              </AvatarFallback>
            )}
          </Avatar>

          <div className="flex flex-col min-w-0 text-left">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-xs text-foreground truncate">{recipient.name}</span>
              {adminLastSeen && Date.now() - adminLastSeen < 30000 && (
                <span className="size-2 rounded-full bg-emerald-500 shrink-0" />
              )}
            </div>
            <span className="text-[10px] text-muted-foreground truncate">
              {adminLastSeen && Date.now() - adminLastSeen >= 30000
                ? \`Active \${formatLastSeen(adminLastSeen)}\`
                : \`@\${recipient.username}\`}
            </span>
          </div>`;

const replacementHeader = `          <div 
            onClick={() => setShowMobileContactInfo(true)}
            className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer hover:opacity-85 transition-opacity"
          >
            <Avatar className="size-9 border border-border shrink-0">
              {recipient.pfpUrl ? (
                <AvatarImage src={recipient.pfpUrl} alt={recipient.name} />
              ) : (
                <AvatarFallback className="bg-primary/10 text-primary font-bold text-sm uppercase">
                  {recipient.name.slice(0, 2)}
                </AvatarFallback>
              )}
            </Avatar>

            <div className="flex flex-col min-w-0 text-left">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-xs text-foreground truncate">{recipient.name}</span>
                {adminLastSeen && Date.now() - adminLastSeen < 30000 && (
                  <span className="size-2 rounded-full bg-emerald-500 shrink-0" />
                )}
              </div>
              <span className="text-[10px] text-muted-foreground truncate">
                {adminLastSeen && Date.now() - adminLastSeen >= 30000
                  ? \`Active \${formatLastSeen(adminLastSeen)}\`
                  : \`@\${recipient.username}\`}
              </span>
            </div>
          </div>`;

let normView = viewContent.replace(/\r\n/g, '\n');
const normTarget = targetHeader.replace(/\r\n/g, '\n');
const normReplacement = replacementHeader.replace(/\r\n/g, '\n');

if (normView.includes(normTarget)) {
  normView = normView.replace(normTarget, normReplacement);
  fs.writeFileSync(viewPath, normView.replace(/\n/g, '\r\n'), 'utf8');
  console.log("Header clickable wrapper successfully updated!");
} else {
  console.error("Could not match the target header block!");
}

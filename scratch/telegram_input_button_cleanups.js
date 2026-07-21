const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/chat-conversation-view.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Replace Textarea with raw textarea tag
content = content.replace('<Textarea\n                    ref={textareaRef}', '<textarea\n                    ref={textareaRef}');
content = content.replace('/>\n                </div>\n              )}', '/>\n                </div>\n              )}'); // Wait, check the closing tag
content = content.replace('style={{ height: "36px" }}\n                  />', 'style={{ height: "36px" }}\n                  />'); // Just plain HTML closing tag works fine for React

// 2. Replace Smile button class
const targetSmile = `              <button
                type="button"
                disabled={isSpamLocked}
                onClick={() => {
                  if (navigator.vibrate) navigator.vibrate(15);
                  if (showStickerMenu) {
                    textareaRef.current?.focus();
                    setTimeout(() => {
                      setShowStickerMenu(false);
                    }, 100);
                  } else {
                    textareaRef.current?.blur();
                    setShowStickerMenu(true);
                  }
                  setShowAttachMenu(false);
                }}
                className={cn(
                  "p-2 hover:bg-muted/80 rounded-full shrink-0 text-muted-foreground transition-colors",
                  showStickerMenu && "text-primary bg-primary/10"
                )}
                title={showStickerMenu ? "Show Keyboard" : (onSendSticker ? "Sticker Menu" : "Emoji Menu")}
              >`;

const replacementSmile = `              <button
                type="button"
                disabled={isSpamLocked}
                onClick={() => {
                  if (navigator.vibrate) navigator.vibrate(15);
                  if (showStickerMenu) {
                    textareaRef.current?.focus();
                    setTimeout(() => {
                      setShowStickerMenu(false);
                    }, 100);
                  } else {
                    textareaRef.current?.blur();
                    setShowStickerMenu(true);
                  }
                  setShowAttachMenu(false);
                }}
                className={cn(
                  "p-2 rounded-full shrink-0 text-muted-foreground hover:text-[#2481cc] dark:hover:text-[#5288c1] transition-colors bg-transparent",
                  showStickerMenu && "text-primary"
                )}
                title={showStickerMenu ? "Show Keyboard" : (onSendSticker ? "Sticker Menu" : "Emoji Menu")}
              >`;

if (content.includes(targetSmile)) {
  content = content.replace(targetSmile, replacementSmile);
  console.log("Smile button hover style updated!");
} else {
  console.error("Target Smile button block not found!");
}

// 3. Replace Cancel Reply button class
const targetCancelReply = `                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setReplyingTo(null);
                      setTimeout(() => textareaRef.current?.focus(), 50);
                    }}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    onTouchStart={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setReplyingTo(null);
                      setTimeout(() => textareaRef.current?.focus(), 50);
                    }}
                    className="p-1 hover:bg-black/5 dark:hover:bg-white/5 rounded-full shrink-0"
                    title="Cancel reply"
                  >`;

const replacementCancelReply = `                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setReplyingTo(null);
                      setTimeout(() => textareaRef.current?.focus(), 50);
                    }}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    onTouchStart={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setReplyingTo(null);
                      setTimeout(() => textareaRef.current?.focus(), 50);
                    }}
                    className="p-1 hover:text-destructive text-muted-foreground transition-colors bg-transparent shrink-0"
                    title="Cancel reply"
                  >`;

if (content.includes(targetCancelReply)) {
  content = content.replace(targetCancelReply, replacementCancelReply);
  console.log("Cancel reply button hover style updated!");
} else {
  console.error("Target Cancel reply button block not found!");
}

// 4. Replace Cancel Recording button class
const targetCancelRecording = `                  <button
                    type="button"
                    onClick={cancelRecording}
                    onMouseDown={(e) => e.preventDefault()}
                    className="p-1 hover:bg-destructive/10 text-destructive rounded-full mr-2 transition-colors shrink-0"
                    title="Cancel recording"
                  >`;

const replacementCancelRecording = `                  <button
                    type="button"
                    onClick={cancelRecording}
                    onMouseDown={(e) => e.preventDefault()}
                    className="p-1 hover:text-destructive text-muted-foreground transition-colors bg-transparent mr-2 shrink-0"
                    title="Cancel recording"
                  >`;

if (content.includes(targetCancelRecording)) {
  content = content.replace(targetCancelRecording, replacementCancelRecording);
  console.log("Cancel recording button hover style updated!");
} else {
  console.error("Target Cancel recording button block not found!");
}

// 5. Replace Paperclip button class
const targetPaperclip = `                <button
                  type="button"
                  disabled={isSpamLocked}
                  onClick={() => {
                    setShowAttachMenu(p => !p);
                    setShowStickerMenu(false);
                  }}
                  onMouseDown={(e) => e.preventDefault()}
                  className={cn(
                    "p-2 hover:bg-muted/80 rounded-full text-muted-foreground transition-colors",
                    showAttachMenu && "text-primary bg-primary/10"
                  )}
                  title="Attach file"
                >`;

const replacementPaperclip = `                <button
                  type="button"
                  disabled={isSpamLocked}
                  onClick={() => {
                    setShowAttachMenu(p => !p);
                    setShowStickerMenu(false);
                  }}
                  onMouseDown={(e) => e.preventDefault()}
                  className={cn(
                    "p-2 rounded-full text-muted-foreground hover:text-[#2481cc] dark:hover:text-[#5288c1] transition-colors bg-transparent",
                    showAttachMenu && "text-primary"
                  )}
                  title="Attach file"
                >`;

if (content.includes(targetPaperclip)) {
  content = content.replace(targetPaperclip, replacementPaperclip);
  console.log("Paperclip button hover style updated!");
} else {
  console.error("Target Paperclip button block not found!");
}

// 6. Replace Mic button class
const targetMic = `                <Button
                  variant="ghost"
                  size="icon"
                  onClick={isRecording ? stopRecording : startRecording}
                  onMouseDown={(e) => e.preventDefault()}
                  disabled={isSpamLocked}
                  className={cn(
                    "size-8.5 rounded-full transition-all flex items-center justify-center",
                    isRecording
                      ? "bg-red-500 text-white hover:bg-red-600 animate-pulse"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                  title={isRecording ? "Stop recording" : "Record voice"}
                >`;

const replacementMic = `                <Button
                  variant="ghost"
                  size="icon"
                  onClick={isRecording ? stopRecording : startRecording}
                  onMouseDown={(e) => e.preventDefault()}
                  disabled={isSpamLocked}
                  className={cn(
                    "size-8.5 rounded-full transition-all flex items-center justify-center bg-transparent",
                    isRecording
                      ? "bg-red-500 text-white hover:bg-red-600 animate-pulse"
                      : "text-muted-foreground hover:text-[#2481cc] dark:hover:text-[#5288c1]"
                  )}
                  title={isRecording ? "Stop recording" : "Record voice"}
                >`;

if (content.includes(targetMic)) {
  content = content.replace(targetMic, replacementMic);
  console.log("Mic button hover style updated!");
} else {
  console.error("Target Mic button block not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Telegram button and textarea cleanups complete!");

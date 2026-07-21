const fs = require('fs');
const https = require('https');

const url = 'https://raw.githubusercontent.com/DrKLO/Telegram/9b50143d8896d255d03155598937e4f3e28afd86/TMessagesProj/src/main/java/org/telegram/ui/Components/Reactions/ReactionsLayoutInBubble.java';
const dest = 'scratch/ReactionsLayoutInBubble.java';

console.log("Starting download of ReactionsLayoutInBubble.java...");

const file = fs.createWriteStream(dest);
https.get(url, (response) => {
  response.pipe(file);
  file.on('finish', () => {
    file.close();
    console.log("Download complete: " + dest);
  });
}).on('error', (err) => {
  fs.unlink(dest);
  console.error("Download failed: " + err.message);
});

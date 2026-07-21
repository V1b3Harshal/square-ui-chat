const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/schema.sql';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

const targetTable = `  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  is_edited BOOLEAN NOT NULL DEFAULT FALSE,
  reply_to_id UUID REFERENCES messages(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()`;

const replacementTable = `  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  is_edited BOOLEAN NOT NULL DEFAULT FALSE,
  view_once BOOLEAN NOT NULL DEFAULT FALSE,
  is_opened BOOLEAN NOT NULL DEFAULT FALSE,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  reply_to_id UUID REFERENCES messages(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()`;

if (content.includes(targetTable)) {
  content = content.replace(targetTable, replacementTable);
  console.log("schema.sql updated!");
} else {
  console.error("Target messages table block not found in schema.sql!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Local schema file synchronization complete!");

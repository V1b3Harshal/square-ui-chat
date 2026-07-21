-- 1. Users table (Admins & regular users)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mnemonic_hash TEXT UNIQUE NOT NULL, -- Hashed 3-word phrase
  username TEXT UNIQUE NOT NULL,       -- e.g., john_doe, admin
  name TEXT NOT NULL,
  age INTEGER,
  bio TEXT,
  pfp_url TEXT,
  role TEXT NOT NULL DEFAULT 'user',   -- 'admin' or 'user'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexing for fast username searches
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);

-- 2. User Sessions (WhatsApp style - 1 active row per user)
CREATE TABLE IF NOT EXISTS user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  session_token TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexing for fast session checks
CREATE INDEX IF NOT EXISTS idx_user_sessions_token ON user_sessions(session_token);

-- 3. Contacts / Friends List
CREATE TABLE IF NOT EXISTS contacts (
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, contact_id)
);

-- 4. Conversations (1-on-1 Rooms)
CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Conversation Participants (Links 2 users to a conversation)
CREATE TABLE IF NOT EXISTS conversation_participants (
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (conversation_id, user_id)
);

-- 6. Messages
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES users(id) ON DELETE SET NULL,
  content TEXT,
  type TEXT NOT NULL DEFAULT 'text',   -- 'text', 'voice', 'image', 'file'
  file_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  is_edited BOOLEAN NOT NULL DEFAULT FALSE,
  view_once BOOLEAN NOT NULL DEFAULT FALSE,
  is_opened BOOLEAN NOT NULL DEFAULT FALSE,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  reply_to_id UUID REFERENCES messages(id) ON DELETE SET NULL,
  payload JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexing for messages retrieval
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);

-- 7. Call Signals (Browser-to-Browser Calls)
CREATE TABLE IF NOT EXISTS call_signals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  caller_id UUID REFERENCES users(id) ON DELETE CASCADE,
  receiver_id UUID REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'ringing', -- 'ringing', 'answered', 'declined', 'ended'
  room_name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexing for calls
CREATE INDEX IF NOT EXISTS idx_call_signals_receiver ON call_signals(receiver_id, status);

-- Enable Realtime for Messages and Calls (Supabase Realtime setup)
alter publication supabase_realtime add table messages;
alter publication supabase_realtime add table call_signals;
alter publication supabase_realtime add table conversations;
alter publication supabase_realtime add table user_sessions;

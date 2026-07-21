// Curated wordlists for generating memorable, safe, and clean 3-word mnemonics.
const ADJECTIVES = [
  "happy", "lazy", "sleepy", "crazy", "lucky", "brave", "clever", "gentle", "silent", "swift",
  "bright", "cozy", "jolly", "daring", "mighty", "kind", "calm", "eager", "bold", "proud",
  "lucky", "funny", "fancy", "silly", "smart", "quick", "quiet", "shiny", "soft", "sweet",
  "warm", "cool", "magic", "wild", "tame", "huge", "tiny", "crisp", "frosty", "sunny",
  "flying", "dancing", "singing", "jumping", "running", "smiling", "laughing", "dreaming"
];

const COLORS = [
  "ruby", "gold", "jade", "onyx", "aqua", "pink", "blue", "lime", "grey", "teal",
  "navy", "plum", "rose", "rust", "sand", "snow", "clay", "coal", "moss", "mint",
  "amber", "bronze", "copper", "silver", "peach", "coral", "olive", "emerald", "azure", "violet",
  "indigo", "scarlet", "crimson", "magenta", "khaki", "beige", "ivory", "pearl", "mustard"
];

const NOUNS = [
  "panda", "koala", "tiger", "lion", "eagle", "shark", "whale", "dolphin", "fox", "wolf",
  "bear", "deer", "hare", "hawk", "owl", "crow", "swan", "seal", "otter", "lynx",
  "badger", "beaver", "falcon", "panther", "leopard", "cheetah", "jaguar", "cougar", "puma", "raccoon",
  "squirrel", "rabbit", "hamster", "gerbil", "ferret", "hedgehog", "sloth", "llama", "alpaca", "camel",
  "giraffe", "zebra", "elephant", "rhino", "hippo", "bison", "buffalo", "moose", "elk"
];

/**
 * Generates a cryptographically secure 3-word mnemonic phrase (adjective-color-noun).
 */
export function generateMnemonic(): string {
  const array = new Uint32Array(3);
  crypto.getRandomValues(array);
  
  const adj = ADJECTIVES[array[0] % ADJECTIVES.length];
  const col = COLORS[array[1] % COLORS.length];
  const nou = NOUNS[array[2] % NOUNS.length];
  
  return `${adj}-${col}-${nou}`;
}

/**
 * Hashes a mnemonic phrase using SHA-256 for secure storage.
 */
export async function hashMnemonic(phrase: string): Promise<string> {
  const cleanPhrase = phrase.trim().toLowerCase();
  const encoder = new TextEncoder();
  const data = encoder.encode(cleanPhrase);
  
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Validates whether a username fits rules (letters and underscores only, min 3 chars).
 */
export function isValidUsername(username: string): boolean {
  if (!username) return false;
  const clean = username.trim().toLowerCase();
  if (clean.length < 3) return false;
  // Match only letters and underscores. No numbers or special characters.
  return /^[a-z_]+$/.test(clean);
}

/**
 * Generates 3 clean available variations of a preferred username.
 */
export function generateUsernameSuggestions(baseName: string): string[] {
  const clean = baseName.trim().toLowerCase().replace(/[^a-z_]/g, "");
  const prefix = clean || "chat";
  
  return [
    `${prefix}_chat`,
    `the_real_${prefix}`,
    `${prefix}_ghost`,
  ];
}

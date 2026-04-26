let counter = -1;

export function getNextKey(): string {
  const keys = (process.env.OPENROUTER_KEYS ?? "").split(",").filter(Boolean);
  if (keys.length === 0) throw new Error("No OpenRouter keys configured");
  
  if (counter === -1) {
    counter = Math.floor(Math.random() * keys.length);
  }
  
  const key = keys[counter % keys.length];
  counter++;
  return key;
}

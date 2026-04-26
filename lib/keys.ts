let counter = 0;

export function getNextKey(): string {
  const keys = (process.env.OPENROUTER_KEYS ?? "").split(",").filter(Boolean);
  if (keys.length === 0) throw new Error("No OpenRouter keys configured");
  const key = keys[counter % keys.length];
  counter++;
  return key;
}

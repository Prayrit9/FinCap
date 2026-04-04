/**
 * Groq API configuration (free tier).
 *
 * Get a free API key (no credit card) at https://console.groq.com
 * → API Keys → Create API Key
 *
 * Add it to a root-level .env file:
 *   EXPO_PUBLIC_GROQ_API_KEY=gsk_...
 *
 * Free tier: 14,400 requests/day, 30 req/min.
 */
export const GROQ_API_KEY: string =
  (process.env.EXPO_PUBLIC_GROQ_API_KEY as string) ?? "";

export const GROQ_MODEL = "llama-3.1-8b-instant";
export const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

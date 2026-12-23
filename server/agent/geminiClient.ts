import { GoogleGenAI } from '@google/genai';

export const GEMINI_AGENT_MODEL = 'gemini-4-hydrogen';

export class MissingGeminiKeyError extends Error {
  public readonly statusCode = 503;
  constructor() {
    super(
      'GEMINI_API_KEY is not configured in the server environment. Configure GEMINI_API_KEY in Settings > Secrets to run Gemini vision and tool-calling agents.'
    );
    this.name = 'MissingGeminiKeyError';
  }
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

export function createServerGeminiClient(): GoogleGenAI {
  if (!isGeminiConfigured()) {
    throw new MissingGeminiKeyError();
  }
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

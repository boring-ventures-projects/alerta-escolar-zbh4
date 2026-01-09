/**
 * AI Configuration
 * Manages OpenAI API configuration and settings
 */

export const AI_CONFIG = {
  apiKey: process.env.OPENAI_API_KEY || process.env.OPEN_AI_KEY || "",
  model: "gpt-4o-mini", // Cost-effective model for classifications
  temperature: 0.3, // Lower temperature for more consistent classifications
  maxTokens: 3000, // Increased to handle full JSON responses with detailed legal advice
  enabled: !!(process.env.OPENAI_API_KEY || process.env.OPEN_AI_KEY),
};

/**
 * Validate AI configuration
 */
export function validateAIConfig(): { isValid: boolean; error?: string } {
  if (!AI_CONFIG.enabled) {
    return {
      isValid: false,
      error: "OpenAI API key not configured. Set OPENAI_API_KEY or OPEN_AI_KEY environment variable.",
    };
  }

  if (!AI_CONFIG.apiKey.startsWith("sk-")) {
    return {
      isValid: false,
      error: "Invalid OpenAI API key format.",
    };
  }

  return { isValid: true };
}

/**
 * Check if AI features are available
 */
export function isAIAvailable(): boolean {
  return AI_CONFIG.enabled && validateAIConfig().isValid;
}

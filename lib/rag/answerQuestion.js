import openai from "../openai.js";
import { buildSystemPrompt, buildUserPrompt } from "./promptBuilder.js";

export async function answerQuestion({
  companyName,
  promptTemplate,
  query,
  retrievedChunks,
  conversationHistory
}) {
  const systemPrompt = buildSystemPrompt({
    companyName,
    promptTemplate
  });

  const userPrompt = buildUserPrompt({
    query,
    retrievedChunks,
    conversationHistory
  });

  const response = await openai.responses.create({
    model: process.env.DEFAULT_CHAT_MODEL || "gpt-4o-mini",
    input: [
      {
        role: "system",
        content: `${systemPrompt}

Rules:
- Be helpful and factual.
- Use the provided context first.
- If context is weak, say you are not fully sure.
- Do not invent policies, guarantees, legal claims, or pricing.`
      },
      {
        role: "user",
        content: userPrompt
      }
    ]
  });

  return {
    answer: response.output_text || "I could not generate an answer.",
    usage: {
      inputTokens: response.usage?.input_tokens || 0,
      outputTokens: response.usage?.output_tokens || 0,
      totalTokens: response.usage?.total_tokens || 0,
      cachedTokens: response.usage?.input_tokens_details?.cached_tokens || 0,
      reasoningTokens: response.usage?.output_tokens_details?.reasoning_tokens || 0
    }
  };
}
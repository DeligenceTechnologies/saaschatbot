import openai from "../openai";

export async function extractLeadFromConversation(messages) {
  const formattedMessages = messages
    .map((item) => `${item.role.toUpperCase()}: ${item.content}`)
    .join("\n");

  const response = await openai.responses.create({
    model: process.env.DEFAULT_CHAT_MODEL || "gpt-4.1-mini",
    text: {
      format: {
        type: "json_schema",
        name: "lead_schema",
        schema: {
          type: "object",
          properties: {
            hasLead: { type: "boolean" },
            name: { type: ["string", "null"] },
            email: { type: ["string", "null"] },
            phone: { type: ["string", "null"] },
            notes: { type: ["string", "null"] }
          },
          required: ["hasLead", "name", "email", "phone", "notes"],
          additionalProperties: false
        }
      }
    },
    input: [
      {
        role: "system",
        content: `Extract lead information only if the visitor clearly shared it.
If not clearly shared, return null fields and hasLead false.`
      },
      {
        role: "user",
        content: `Conversation:
${formattedMessages}`
      }
    ]
  });

  try {
    const parsed = JSON.parse(response.output_text || "{}");
    return parsed;
  } catch (error) {
    return {
      hasLead: false,
      name: null,
      email: null,
      phone: null,
      notes: null
    };
  }
}
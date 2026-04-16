import openai from "../openai.js";

export async function parseImage(buffer, fileName = "image") {
  const base64 = buffer.toString("base64");

  const response = await openai.responses.create({
    model: "gpt-4.1-mini",
    input: [
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: `Describe this image in a useful knowledge-base way. Extract visible text if any. File name: ${fileName}`
          },
          {
            type: "input_image",
            image_url: `data:image/png;base64,${base64}`
          }
        ]
      }
    ]
  });

  const text = response.output_text || "";

  return {
    text,
    metadata: {
      sourceType: "image"
    }
  };
}
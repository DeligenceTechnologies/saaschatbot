import docx4js from "docx4js";

export async function parseDocx(buffer) {
  const doc = await docx4js.load(buffer);
  const textParts = [];

  doc.officeDocument.content().forEach((node) => {
    try {
      const text = node.text && typeof node.text === "function" ? node.text() : "";
      if (text) {
        textParts.push(text);
      }
    } catch (error) {
      console.error("DOCX parse node error:", error.message);
    }
  });

  return {
    text: textParts.join("\n"),
    metadata: {
      sourceType: "docx"
    }
  };
}
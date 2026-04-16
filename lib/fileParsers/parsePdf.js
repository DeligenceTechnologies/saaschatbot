import { createRequire } from "module";

const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");

export async function parsePdf(buffer) {
  const data = await pdfParse(buffer);
  const info = data?.info || {};

  return {
    text: data?.text || "",
    metadata: {
      sourceType: "pdf",
      fileParser: "pdf-parse",
      pages: Number(data?.numpages || 0),
      pdfAuthor: info.Author ? String(info.Author) : "",
      pdfCreator: info.Creator ? String(info.Creator) : "",
      pdfProducer: info.Producer ? String(info.Producer) : "",
      pdfTitle: info.Title ? String(info.Title) : "",
      pdfSubject: info.Subject ? String(info.Subject) : ""
    }
  };
}
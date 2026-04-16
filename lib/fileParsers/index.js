import { parseTxt } from "./parseTxt.js";
import { parsePdf } from "./parsePdf.js";
import { parseDocx } from "./parseDocx.js";
import { parseXlsx } from "./parseXlsx.js";
import { parseImage } from "./parseImage.js";

export async function parseFileByType({ buffer, fileType, fileName }) {
  const lowerType = (fileType || "").toLowerCase();
  const lowerName = (fileName || "").toLowerCase();

  if (lowerType.includes("text/plain") || lowerName.endsWith(".txt")) {
    return parseTxt(buffer);
  }

  if (lowerType.includes("pdf") || lowerName.endsWith(".pdf")) {
    return parsePdf(buffer);
  }

  if (lowerType.includes("wordprocessingml.document") || lowerName.endsWith(".docx")) {
    return parseDocx(buffer);
  }

  if (
    lowerType.includes("spreadsheetml") ||
    lowerType.includes("excel") ||
    lowerName.endsWith(".xlsx") ||
    lowerName.endsWith(".xls")
  ) {
    return parseXlsx(buffer);
  }

  if (lowerType.startsWith("image/")) {
    return parseImage(buffer, fileName);
  }

  throw new Error(`Unsupported file type: ${fileType}`);
}
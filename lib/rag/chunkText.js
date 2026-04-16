export function chunkText(text, options = {}) {
    const chunkSize = options.chunkSize || 1000;
    const overlap = options.overlap || 150;
  
    if (!text || !text.trim()) {
      return [];
    }
  
    const normalized = text
      .replace(/\r\n/g, "\n")
      .replace(/\t/g, " ")
      .replace(/[ ]{2,}/g, " ")
      .trim();
  
    const chunks = [];
    let start = 0;
  
    while (start < normalized.length) {
      let end = start + chunkSize;
      if (end > normalized.length) {
        end = normalized.length;
      }
  
      const chunk = normalized.slice(start, end).trim();
  
      if (chunk) {
        chunks.push(chunk);
      }
  
      if (end === normalized.length) {
        break;
      }
  
      start = end - overlap;
      if (start < 0) {
        start = 0;
      }
    }
  
    return chunks;
  }
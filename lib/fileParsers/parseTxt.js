export async function parseTxt(buffer) {
    const text = buffer.toString("utf-8");
    return {
      text,
      metadata: {
        sourceType: "txt"
      }
    };
  }
import fs from "fs/promises";

export async function readUploadedFile(file) {
  const buffer = await fs.readFile(file.path);
  return buffer;
}
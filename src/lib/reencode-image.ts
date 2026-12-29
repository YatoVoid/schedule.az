import sharp from "sharp";

const MAX_EDGE = 1600;

// Phone photos carry location data. Re-encoding keeps only the pixels.
export async function reencodeImage(bytes: Buffer, mimeType: string): Promise<Buffer | null> {
  try {
    const image = sharp(bytes).rotate().resize(MAX_EDGE, MAX_EDGE, { fit: "inside", withoutEnlargement: true });
    if (mimeType === "image/png") return await image.png().toBuffer();
    if (mimeType === "image/webp") return await image.webp({ quality: 85 }).toBuffer();
    return await image.jpeg({ quality: 85 }).toBuffer();
  } catch {
    return null;
  }
}

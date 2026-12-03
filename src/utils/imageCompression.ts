/**
 * Compresses an uploaded image file client-side via HTMLCanvasElement into a
 * clean JPEG data URL sized safely below Firestore's 150KB field ceiling.
 */
export async function compressProductImageFile(
  file: File,
  maxWidth = 520,
  maxBytesLength = 120000
): Promise<{ dataUrl: string; approxKB: number }> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please choose a valid JPG, PNG, or WebP image file.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read selected image."));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxWidth / Math.max(img.width, 1));
    let targetW = Math.max(120, Math.round(img.width * scale));
    let targetH = Math.max(120, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas image compression is unavailable in this browser.");
    }

    let dataUrl = "";
    const qualities = [0.82, 0.72, 0.62, 0.5];

    for (let pass = 0; pass < 2; pass += 1) {
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.fillStyle = "#FAF6F7";
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      for (const quality of qualities) {
        dataUrl = canvas.toDataURL("image/jpeg", quality);
        if (dataUrl.length <= maxBytesLength) {
          return {
            dataUrl,
            approxKB: Math.max(1, Math.round((dataUrl.length * 0.75) / 1024)),
          };
        }
      }

      targetW = Math.max(120, Math.round(targetW * 0.75));
      targetH = Math.max(120, Math.round(targetH * 0.75));
    }

    if (dataUrl.length > 145000) {
      throw new Error(
        "Image is still too large after compression. Please pick a smaller photo."
      );
    }

    return {
      dataUrl,
      approxKB: Math.max(1, Math.round((dataUrl.length * 0.75) / 1024)),
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

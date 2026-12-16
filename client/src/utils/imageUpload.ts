/**
 * Resizes and compresses a selected image file into a square 400x400 JPEG data URL
 * ready for Cloudinary avatar upload.
 */
export async function compressProfilePhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Image is too large. Choose an image under 10 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Could not read the selected image file.'));
      image.src = objectUrl;
    });

    const size = 400;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Image compression is unavailable in this browser.');
    }

    const minSide = Math.min(img.width, img.height);
    const sx = Math.max(0, (img.width - minSide) / 2);
    const sy = Math.max(0, (img.height - minSide) / 2);

    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    if (dataUrl.length > 350000) {
      return canvas.toDataURL('image/jpeg', 0.7);
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export interface PreparedVerificationDocument {
  dataUrl: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Unable to read the selected file.'));
      }
    };
    reader.onerror = () => reject(new Error('Unable to read the selected file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Validates and prepares an ID document (JPG, PNG, WebP, or PDF up to 5 MB)
 * for upload to Cloudinary via the backend.
 */
export async function prepareVerificationDocumentUpload(
  file: File,
): Promise<PreparedVerificationDocument> {
  const lowerName = file.name.toLowerCase();
  const isPdf = file.type === 'application/pdf' || (!file.type && lowerName.endsWith('.pdf'));
  const isAllowedImage =
    file.type === 'image/jpeg' ||
    file.type === 'image/jpg' ||
    file.type === 'image/png' ||
    file.type === 'image/webp' ||
    (!file.type && /\.(jpe?g|png|webp)$/.test(lowerName));

  if (!isPdf && !isAllowedImage) {
    throw new Error('Please upload an ID document as JPG, PNG, WebP, or PDF.');
  }

  const maxBytes = 5 * 1024 * 1024;
  if (file.size === 0) {
    throw new Error('Selected file is empty.');
  }
  if (file.size > maxBytes) {
    throw new Error('ID document is too large. Maximum file size is 5 MB.');
  }

  if (isPdf) {
    const dataUrl = await readFileAsDataUrl(file);
    const normalized = dataUrl.startsWith('data:application/pdf;base64,')
      ? dataUrl
      : dataUrl.replace(/^data:[^;]*;base64,/, 'data:application/pdf;base64,');
    return {
      dataUrl: normalized,
      filename: file.name || 'id-document.pdf',
      mimeType: 'application/pdf',
      sizeBytes: file.size,
    };
  }

  // Downscale very large camera images (>1800px or >1.5MB) while keeping full legibility for admin review
  if (file.size > 1_500_000) {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('Could not read the selected image file.'));
        image.src = objectUrl;
      });
      const maxDim = 1800;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressedUrl = canvas.toDataURL('image/jpeg', 0.88);
        return {
          dataUrl: compressedUrl,
          filename: file.name || 'id-document.jpg',
          mimeType: 'image/jpeg',
          sizeBytes: Math.round((compressedUrl.length * 3) / 4),
        };
      }
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  const dataUrl = await readFileAsDataUrl(file);
  return {
    dataUrl,
    filename: file.name || 'id-document.jpg',
    mimeType: file.type === 'image/jpg' ? 'image/jpeg' : file.type || 'image/jpeg',
    sizeBytes: file.size,
  };
}

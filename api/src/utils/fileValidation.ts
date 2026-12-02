import fs from 'fs';
import path from 'path';

export interface DetectedFileType {
  mimeType: 'image/jpeg' | 'image/png' | 'application/pdf';
  extension: '.jpg' | '.png' | '.pdf';
}

export function detectFileTypeFromBuffer(buffer: Buffer): DetectedFileType | null {
  if (buffer.length < 8) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mimeType: 'image/jpeg', extension: '.jpg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mimeType: 'image/png', extension: '.png' };
  }

  // PDF: %PDF- (25 50 44 46 2D)
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  ) {
    return { mimeType: 'application/pdf', extension: '.pdf' };
  }

  return null;
}

export function getUploadRootDir(): string {
  const configured = process.env.UPLOAD_DIR || path.resolve(process.cwd(), '../uploads');
  return path.resolve(configured);
}

export function getRoomsUploadDir(): string {
  return path.join(getUploadRootDir(), 'rooms');
}

export function getProofsUploadDir(): string {
  return path.join(getUploadRootDir(), 'proofs');
}

export function ensureUploadDirs(): void {
  fs.mkdirSync(getRoomsUploadDir(), { recursive: true });
  fs.mkdirSync(getProofsUploadDir(), { recursive: true });
}

export function safeDeleteFile(filePath: string): void {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    // Abaikan kesalahan hapus berkas pembersihan
  }
}

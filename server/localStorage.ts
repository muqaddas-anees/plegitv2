import { Response } from "express";
import { randomUUID } from "crypto";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { createReadStream } from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Base directory for storing files
// Store uploads outside of public directory to prevent static file serving
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, "../uploads");
const PUBLIC_DIR = process.env.PUBLIC_UPLOAD_DIR || path.join(__dirname, "../uploads/public");

export class FileNotFoundError extends Error {
  constructor() {
    super("File not found");
    this.name = "FileNotFoundError";
    Object.setPrototypeOf(this, FileNotFoundError.prototype);
  }
}

export class LocalFileStorageService {
  constructor() {
    // Ensure directories exist
    this.ensureDirectories();
  }

  private async ensureDirectories() {
    try {
      await fs.mkdir(UPLOAD_DIR, { recursive: true });
      await fs.mkdir(PUBLIC_DIR, { recursive: true });
      await fs.mkdir(path.join(UPLOAD_DIR, "private"), { recursive: true });
      await fs.mkdir(path.join(UPLOAD_DIR, "public"), { recursive: true });
    } catch (error) {
      console.error("Error creating upload directories:", error);
    }
  }

  // Save a file from buffer
  async saveFile(
    fileBuffer: Buffer,
    filename: string,
    visibility: "public" | "private" = "private"
  ): Promise<string> {
    await this.ensureDirectories();

    const fileId = randomUUID();
    const ext = path.extname(filename);
    const baseName = path.basename(filename, ext);
    // Store original filename in metadata, use ID as actual filename
    const finalFilename = `${fileId}${ext}`;
    const metadataFilename = `${fileId}.meta.json`;

    const dir = visibility === "public" 
      ? path.join(PUBLIC_DIR, visibility) 
      : path.join(UPLOAD_DIR, visibility);
    
    const filePath = path.join(dir, finalFilename);
    const metadataPath = path.join(dir, metadataFilename);
    
    // Save file
    await fs.writeFile(filePath, fileBuffer);
    
    // Save metadata (original filename)
    await fs.writeFile(metadataPath, JSON.stringify({
      originalFilename: filename,
      uploadedAt: new Date().toISOString(),
    }));

    // Return the relative path that can be used in URLs
    if (visibility === "public") {
      return `/uploads/public/${finalFilename}`;
    }
    return `/api/files/private/${fileId}`;
  }

  // Get file path from URL path
  private getFilePath(urlPath: string): { fullPath: string; isPublic: boolean } | null {
    // Handle /api/file/{fileId} (optimized endpoint)
    if (urlPath.startsWith("/api/file/")) {
      const fileId = urlPath.split("/api/file/")[1];
      return { fullPath: path.join(UPLOAD_DIR, "private"), isPublic: false };
    }

    // Handle /api/files/private/{fileId}
    if (urlPath.startsWith("/api/files/private/")) {
      const fileId = urlPath.split("/api/files/private/")[1];
      return { fullPath: path.join(UPLOAD_DIR, "private"), isPublic: false };
    }

    // Handle /api/files/{path}
    if (urlPath.startsWith("/api/files/")) {
      const filePath = urlPath.split("/api/files/")[1];
      return { fullPath: path.join(UPLOAD_DIR, "private", filePath), isPublic: false };
    }

    // Handle /uploads/public/{filename}
    if (urlPath.startsWith("/uploads/public/")) {
      const filename = urlPath.split("/uploads/public/")[1];
      return { fullPath: path.join(PUBLIC_DIR, "public", filename), isPublic: true };
    }

    // Handle /objects/{path} (legacy format)
    if (urlPath.startsWith("/objects/")) {
      const objectPath = urlPath.split("/objects/")[1];
      return { fullPath: path.join(UPLOAD_DIR, "private", objectPath), isPublic: false };
    }

    return null;
  }

  // Get file path by ID (optimized - avoid directory listing)
  private async getFileById(fileId: string, baseDir: string): Promise<string | null> {
    // Try common extensions first (most files will match)
    const commonExts = [".pdf", ".jpg", ".jpeg", ".png", ".gif", ".doc", ".docx", ".txt", ".zip"];
    
    for (const ext of commonExts) {
      const testPath = path.join(baseDir, `${fileId}${ext}`);
      try {
        await fs.access(testPath);
        return testPath;
      } catch {
        // Continue to next extension
      }
    }
    
    // Fallback: list directory only if common extensions don't match
    try {
      const files = await fs.readdir(baseDir);
      const matchingFile = files.find(f => f.startsWith(fileId) && !f.endsWith('.meta.json'));
      if (matchingFile) {
        return path.join(baseDir, matchingFile);
      }
    } catch {
      // Directory doesn't exist or can't be read
    }
    
    return null;
  }

  // Serve a file to the response (optimized with streaming)
  async serveFile(urlPath: string, res: Response): Promise<void> {
    const fileInfo = this.getFilePath(urlPath);
    if (!fileInfo) {
      throw new FileNotFoundError();
    }

    // If it's a file ID in private directory, find the file
    let actualPath: string | null;
    if (urlPath.startsWith("/api/files/private/") || urlPath.startsWith("/api/file/")) {
      const fileId = urlPath.includes("/api/file/") 
        ? urlPath.split("/api/file/")[1]
        : urlPath.split("/api/files/private/")[1];
      
      actualPath = await this.getFileById(fileId, fileInfo.fullPath);
      if (!actualPath) {
        throw new FileNotFoundError();
      }
    } else {
      actualPath = fileInfo.fullPath;
      // Quick existence check
      try {
        await fs.access(actualPath);
      } catch {
        throw new FileNotFoundError();
      }
    }

    // Get file stats for headers (fast operation)
    const stats = await fs.stat(actualPath);
    const ext = path.extname(actualPath);
    
    // Determine content type
    const contentTypes: Record<string, string> = {
      ".pdf": "application/pdf",
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".png": "image/png",
      ".gif": "image/gif",
      ".txt": "text/plain",
      ".doc": "application/msword",
      ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ".zip": "application/zip",
    };
    const contentType = contentTypes[ext.toLowerCase()] || "application/octet-stream";

    // Set headers
    res.set({
      "Content-Type": contentType,
      "Content-Length": stats.size.toString(),
      "Cache-Control": fileInfo.isPublic ? "public, max-age=86400" : "private, max-age=86400",
      "Accept-Ranges": "bytes", // Enable range requests for better performance
    });

    // Use streaming for better performance (doesn't load entire file into memory)
    const stream = createReadStream(actualPath);
    
    stream.pipe(res);
    
    stream.on('error', (err) => {
      if (!res.headersSent) {
        res.status(500).json({ error: "Error reading file" });
      }
    });
    
    res.on('close', () => {
      if (!stream.destroyed) {
        stream.destroy();
      }
    });
  }

  // Delete a file
  async deleteFile(urlPath: string): Promise<void> {
    const fileInfo = this.getFilePath(urlPath);
    if (!fileInfo) {
      throw new FileNotFoundError();
    }

    let actualPath: string;
    if (urlPath.startsWith("/api/files/private/")) {
      const fileId = urlPath.split("/api/files/private/")[1];
      try {
        const files = await fs.readdir(fileInfo.fullPath);
        const matchingFile = files.find(f => f.startsWith(fileId));
        if (!matchingFile) {
          throw new FileNotFoundError();
        }
        actualPath = path.join(fileInfo.fullPath, matchingFile);
      } catch {
        throw new FileNotFoundError();
      }
    } else {
      actualPath = fileInfo.fullPath;
    }

    try {
      await fs.unlink(actualPath);
    } catch (error) {
      throw new FileNotFoundError();
    }
  }

  // Normalize path (convert cloud storage paths to local paths)
  normalizePath(rawPath: string): string {
    // If already a local path, return as is
    if (rawPath.startsWith("/uploads/") || rawPath.startsWith("/api/files/") || rawPath.startsWith("/objects/")) {
      return rawPath;
    }

    // If it's a cloud storage URL, extract the path
    if (rawPath.includes("storage.googleapis.com")) {
      const url = new URL(rawPath);
      const pathParts = url.pathname.split("/");
      const objectPath = pathParts.slice(2).join("/");
      return `/objects/${objectPath}`;
    }

    return rawPath;
  }
}

export const localFileStorage = new LocalFileStorageService();


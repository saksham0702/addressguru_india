export interface StoredMediaFile {
  key: string; // Relative key e.g. "listings/2026/10/22/a1b2c3d4e5f6.webp"
  originalName: string;
  sanitizedName: string;
  mimeType: string;
  sizeBytes: number;
  isPublic: boolean;
  module: string;
  url: string;
}

export interface StorageAdapter {
  save(
    buffer: Buffer,
    module: string,
    extension: string,
    prefix?: string
  ): Promise<{ key: string; absolutePath: string }>;
  delete(key: string): Promise<boolean>;
  exists(key: string): Promise<boolean>;
  resolveAbsolutePath(key: string): string;
}

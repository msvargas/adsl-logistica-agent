export class StorageService {
  private bucket: R2Bucket

  constructor(bucket: R2Bucket) {
    this.bucket = bucket
  }

  /**
   * Uploads an image binary buffer to Cloudflare R2 storage.
   * @param buffer The image binary data as an ArrayBuffer.
   * @param fileName The unique file name or key to store in the R2 bucket.
   * @returns The file identifier/key.
   */
  async uploadImage(buffer: ArrayBuffer, fileName: string): Promise<string> {
    await this.bucket.put(fileName, buffer)
    return fileName
  }
}

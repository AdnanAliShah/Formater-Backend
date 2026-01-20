import sharp from 'sharp';

export class ImageService {
  async convertImage(
    file: Express.Multer.File,
    format: string,
  ): Promise<Buffer> {
    try {
      const supportedFormats = ['jpeg', 'jpg', 'png', 'webp', 'gif', 'tiff'];
      const normalizedFormat = format.toLowerCase() === 'jpg' ? 'jpeg' : format.toLowerCase();
      
      if (!supportedFormats.includes(normalizedFormat)) {
        throw new Error(`Unsupported format: ${format}. Supported formats: ${supportedFormats.join(', ')}`);
      }

      let converter = sharp(file.buffer);
      
      // Apply format conversion with appropriate quality settings
      if (normalizedFormat === 'webp') {
        return await converter.webp({ quality: 80 }).toBuffer();
      } else if (normalizedFormat === 'jpeg') {
        return await converter.jpeg({ quality: 90 }).toBuffer();
      } else if (normalizedFormat === 'png') {
        return await converter.png({ quality: 90 }).toBuffer();
      } else if (normalizedFormat === 'gif') {
        return await converter.gif().toBuffer();
      } else if (normalizedFormat === 'tiff') {
        return await converter.tiff().toBuffer();
      }
      
      // Fallback to toFormat for any other formats
      return await converter.toFormat(normalizedFormat as any).toBuffer();
    } catch (error) {
      throw new Error(`Image conversion error: ${error.message}`);
    }
  }
}

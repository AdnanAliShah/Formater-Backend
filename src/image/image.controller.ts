import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  Query,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ImageService } from './image.service';
import type { Response } from 'express';

@Controller('image')
export class ImageController {
  constructor(private readonly imageService: ImageService) { }

  @Post('convert')
  @UseInterceptors(FileInterceptor('file'))

  async convertImage(
    @UploadedFile() file: Express.Multer.File,
    @Query('format') format: string,
    @Res() res: Response,
  ) {
    console.log(`[IMAGE] Request received - File: ${file?.originalname}, Format: ${format}`);
    console.log(`[IMAGE] File object exists:`, !!file);
    
    if (!file) {
      console.error('[IMAGE] Error: No file uploaded');
      return res.status(400).json({ message: 'No file uploaded. Please select an image.' });
    }

    if (!format) {
      console.error('[IMAGE] Error: No format specified');
      return res.status(400).json({ message: 'No format specified' });
    }

    try {
      console.log(`[IMAGE] Starting conversion: ${file.originalname} -> ${format}`);
      const result = await this.imageService.convertImage(file, format);
      console.log(`[IMAGE] Conversion successful, buffer size: ${result.length} bytes`);

      // Determine MIME type based on format
      const mimeTypeMap = {
        'jpg': 'image/jpeg',
        'jpeg': 'image/jpeg',
        'png': 'image/png',
        'webp': 'image/webp',
        'gif': 'image/gif',
        'tiff': 'image/tiff',
      };
      
      const normalizedFormat = format.toLowerCase() === 'jpg' ? 'jpeg' : format.toLowerCase();
      const mimeType = mimeTypeMap[normalizedFormat] || `image/${normalizedFormat}`;
      
      res.set({
        'Content-Type': mimeType,
        'Content-Disposition': `attachment; filename=converted.${format.toLowerCase()}`,
      });

      res.send(result);
    } catch (error) {
      console.error('[IMAGE] Conversion failed:', error);
      return res.status(500).json({
        message: 'Conversion failed',
        error: error.message
      });
    }
  }
}

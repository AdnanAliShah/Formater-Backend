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
import { PdfService } from '../pdf/pdf.service';
import type { Response } from 'express';

@Controller('image')
export class ImageController {
  constructor(
    private readonly imageService: ImageService,
    private readonly pdfService: PdfService,
  ) {}

  @Post('convert')
  @UseInterceptors(FileInterceptor('file'))

  async convertImage(
    @UploadedFile() file: Express.Multer.File,
    @Query('format') format: string,
    @Res() res: Response,
  ) {
    console.log(`[IMAGE] Request received - File: ${file?.originalname}, Format: ${format}`);
    console.log(`[IMAGE] File object exists:`, !!file);
    console.log(`[IMAGE] File MIME type: ${file?.mimetype}`);
    
    if (!file) {
      console.error('[IMAGE] Error: No file uploaded');
      return res.status(400).json({ message: 'No file uploaded. Please select an image.' });
    }

    if (!format) {
      console.error('[IMAGE] Error: No format specified');
      return res.status(400).json({ message: 'No format specified' });
    }

    // Check if PDF
    const isPDF = file.originalname.toLowerCase().endsWith('.pdf') || 
                 file.mimetype === 'application/pdf';
    
    if (isPDF) {
      console.log('[IMAGE] PDF file detected, routing to PDF service for image conversion');
      try {
        const result = await this.pdfService.pdfToImage(file.buffer, format);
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
        console.log('[IMAGE] PDF to image conversion successful');
        return res.send(result);
      } catch (error) {
        console.error('[IMAGE] PDF conversion failed:', error.message);
        return res.status(500).json({
          message: 'PDF to image conversion failed',
          error: error.message
        });
      }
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

import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  Query,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { PdfService } from './pdf.service';
import type { Response } from 'express';

@Controller('pdf')
export class PdfController {
  constructor(private readonly pdfService: PdfService) {}

  @Post('convert')
  @UseInterceptors(FileInterceptor('file', {
    limits: {
      fileSize: 50 * 1024 * 1024, // 50MB
    }
  }))
  async convertPdf(
    @UploadedFile() file: Express.Multer.File,
    @Query('format') format: string,
    @Res() res: Response,
  ) {
    console.log(`[PDF] Request received - File: ${file?.originalname}, Format: ${format}`);

    if (!file) {
      console.error('[PDF] Error: No file uploaded');
      return res.status(400).json({ message: 'No file uploaded' });
    }

    // Verify it's a PDF
    const isPDF = file.originalname.toLowerCase().endsWith('.pdf') || 
                 file.mimetype === 'application/pdf';
    
    if (!isPDF) {
      console.error('[PDF] Error: File is not a PDF');
      return res.status(400).json({ message: 'Please upload a PDF file' });
    }

    if (!format) {
      console.error('[PDF] Error: No format specified');
      return res.status(400).json({ message: 'No format specified' });
    }

    if (!file.buffer || file.buffer.length === 0) {
      console.error('[PDF] Error: File is empty');
      return res.status(400).json({ message: 'File is empty' });
    }

    console.log(`[PDF] Starting conversion: ${file.originalname} -> ${format}, Size: ${file.buffer.length} bytes`);

    try {
      let result: any;
      let mimeType: string;
      let filename: string;

      if (format === 'txt') {
        result = await this.pdfService.pdfToText(file.buffer);
        mimeType = 'text/plain';
        filename = 'converted.txt';
        
        res.set({
          'Content-Type': mimeType,
          'Content-Disposition': `attachment; filename=${filename}`,
        });
        console.log('[PDF] TXT conversion successful');
        res.send(result);

      } else if (format === 'csv') {
        result = await this.pdfService.pdfToCsv(file.buffer);
        mimeType = 'text/csv';
        filename = 'converted.csv';
        
        res.set({
          'Content-Type': mimeType,
          'Content-Disposition': `attachment; filename=${filename}`,
        });
        console.log('[PDF] CSV conversion successful');
        res.send(result);

      } else if (format === 'json') {
        result = await this.pdfService.pdfToJson(file.buffer);
        mimeType = 'application/json';
        filename = 'converted.json';
        
        res.set({
          'Content-Type': mimeType,
          'Content-Disposition': `attachment; filename=${filename}`,
        });
        console.log('[PDF] JSON conversion successful');
        res.send(JSON.stringify(result, null, 2));

      } else if (format === 'png' || format === 'jpg' || format === 'jpeg' || 
                 format === 'webp' || format === 'gif' || format === 'tiff') {
        result = await this.pdfService.pdfToImage(file.buffer, format);
        const mimeTypeMap = {
          'jpg': 'image/jpeg',
          'jpeg': 'image/jpeg',
          'png': 'image/png',
          'webp': 'image/webp',
          'gif': 'image/gif',
          'tiff': 'image/tiff',
        };
        mimeType = mimeTypeMap[format] || `image/${format}`;
        filename = `converted.${format}`;
        
        res.set({
          'Content-Type': mimeType,
          'Content-Disposition': `attachment; filename=${filename}`,
        });
        console.log('[PDF] Image conversion successful');
        res.send(result);

      } else {
        console.error(`[PDF] Unsupported format: ${format}`);
        return res.status(400).json({ 
          message: `Unsupported format: ${format}. Supported formats: txt, csv, json, png, jpg, jpeg, webp, gif, tiff` 
        });
      }

    } catch (error) {
      console.error('[PDF] Conversion failed:', error.message);
      return res.status(500).json({
        message: 'Conversion failed',
        error: error.message
      });
    }
  }
}

import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  Query,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { DataService } from './data.service';
import { PdfService } from '../pdf/pdf.service';
import type { Response } from 'express';

@Controller('data')
export class DataController {
  constructor(
    private readonly dataService: DataService,
    private readonly pdfService: PdfService,
  ) {}

  @Post('convert')
  @UseInterceptors(FileInterceptor('file'))
  async convert(
    @UploadedFile() file: Express.Multer.File,
    @Query('format') format: string,
    @Res() res: Response,
  ) {
    console.log(`[DATA] Request received - File: ${file?.originalname}, Format: ${format}`);
    console.log(`[DATA] File MIME type: ${file?.mimetype}`);
    
    if (!file) {
      console.error('[DATA] Error: No file uploaded');
      return res.status(400).json({ message: 'No file uploaded' });
    }

    if (!format) {
      console.error('[DATA] Error: No format specified');
      return res.status(400).json({ message: 'No format specified' });
    }

    if (!file.buffer || file.buffer.length === 0) {
      console.error('[DATA] Error: File is empty');
      return res.status(400).json({ message: 'File is empty' });
    }

    // Check if PDF
    const isPDF = file.originalname.toLowerCase().endsWith('.pdf') || 
                 file.mimetype === 'application/pdf';
    
    if (isPDF) {
      console.log('[DATA] PDF file detected, routing to PDF service for data conversion');
      try {
        let result: any;
        let mimeType: string;
        let filename: string;

        if (format === 'txt') {
          result = await this.pdfService.pdfToText(file.buffer);
          mimeType = 'text/plain';
          filename = 'converted.txt';
        } else if (format === 'csv') {
          result = await this.pdfService.pdfToCsv(file.buffer);
          mimeType = 'text/csv';
          filename = 'converted.csv';
        } else if (format === 'json') {
          result = await this.pdfService.pdfToJson(file.buffer);
          result = JSON.stringify(result, null, 2);
          mimeType = 'application/json';
          filename = 'converted.json';
        } else {
          return res.status(400).json({ 
            message: `Unsupported format for PDF: ${format}. Supported: txt, csv, json` 
          });
        }

        res.set({
          'Content-Type': mimeType,
          'Content-Disposition': `attachment; filename=${filename}`,
        });
        console.log('[DATA] PDF to data conversion successful');
        return res.send(result);
      } catch (error) {
        console.error('[DATA] PDF conversion failed:', error.message);
        return res.status(500).json({
          message: 'PDF conversion failed',
          error: error.message
        });
      }
    }

    let result;
    console.log(`[DATA] Starting conversion: ${file.originalname} -> ${format}, File size: ${file.buffer.length} bytes`);

    try {
      if (format === 'csv') {
        try {
          const fileContent = file.buffer.toString();
          console.log('[DATA] File content (first 100 chars):', fileContent.substring(0, 100));
          const json = JSON.parse(fileContent);
          result = this.dataService.jsonToCsv(json);
          console.log('[DATA] CSV conversion successful');
        } catch (error) {
          console.error('[DATA] CSV conversion error:', error.message);
          return res.status(400).json({ message: `CSV conversion failed: ${error.message}` });
        }

        res.set({
          'Content-Type': 'text/csv',
          'Content-Disposition': 'attachment; filename=converted.csv',
        });

      } else if (format === 'json') {
        try {
          result = await this.dataService.csvToJson(file.buffer);
        } catch (error) {
          console.error('[DATA] CSV parse error:', error.message);
          return res.status(400).json({ message: 'Invalid CSV file' });
        }

        res.set({
          'Content-Type': 'application/json',
          'Content-Disposition': 'attachment; filename=converted.json',
        });

        result = JSON.stringify(result, null, 2);

      } else if (format === 'txt') {
        try {
          const fileContent = file.buffer.toString();
          const json = JSON.parse(fileContent);
          result = this.dataService.jsonToTxt(json);
          console.log('[DATA] TXT conversion successful');
        } catch (error) {
          console.error('[DATA] TXT conversion error:', error.message);
          return res.status(400).json({ message: `TXT conversion failed: ${error.message}` });
        }

        res.set({
          'Content-Type': 'text/plain',
          'Content-Disposition': 'attachment; filename=converted.txt',
        });
      } else {
        console.error(`[DATA] Unsupported format: ${format}`);
        return res.status(400).json({ message: `Unsupported format: ${format}` });
      }

      console.log(`[DATA] Conversion successful`);
      res.send(result);
    } catch (error) {
      console.error('[DATA] Conversion failed:', error);
      return res.status(500).json({
        message: 'Conversion failed',
        error: error.message
      });
    }
  }
}

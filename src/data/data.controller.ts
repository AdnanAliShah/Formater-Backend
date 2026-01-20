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
import type { Response } from 'express';

@Controller('data')
export class DataController {
  constructor(private readonly dataService: DataService) { }

  @Post('convert')
  @UseInterceptors(FileInterceptor('file'))
  async convert(
    @UploadedFile() file: Express.Multer.File,
    @Query('format') format: string,
    @Res() res: Response,
  ) {
    console.log(`[DATA] Request received - File: ${file?.originalname}, Format: ${format}`);
    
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

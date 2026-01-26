import {
  Controller,
  Post,
  UploadedFiles,
  UseInterceptors,
  Res,
  UploadedFile,
} from '@nestjs/common';
import { FilesInterceptor, FileInterceptor } from '@nestjs/platform-express';
import { DocumentService } from './document.service';
import { PdfService } from '../pdf/pdf.service';
import type { Response } from 'express';

@Controller('document')
export class DocumentController {
  constructor(
    private readonly documentService: DocumentService,
    private readonly pdfService: PdfService,
  ) {}

  @Post('images-to-pdf')
  @UseInterceptors(FilesInterceptor('files', 20, {
    limits: {
      fileSize: 50 * 1024 * 1024, // 50MB
    }
  }))
  async imagesToPdf(
    @UploadedFiles() files: Express.Multer.File[],
    @Res() res: Response,
  ) {
    console.log(`[DOCUMENT] Images-to-PDF request received with ${files?.length} files`);
    
    if (!files || files.length === 0) {
      console.error('[DOCUMENT] Error: No files uploaded');
      return res.status(400).json({ message: 'No files uploaded' });
    }

    try {
      console.log(`[DOCUMENT] Starting images-to-pdf conversion with ${files.length} files`);
      const pdfBuffer = await this.documentService.imagesToPdf(files);
      console.log(`[DOCUMENT] PDF conversion successful, buffer size: ${pdfBuffer.length} bytes`);

      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename=converted.pdf',
      });

      res.send(pdfBuffer);
    } catch (error) {
      console.error('[DOCUMENT] PDF conversion failed:', error);
      return res.status(500).json({
        message: 'Conversion failed',
        error: error.message
      });
    }
  }

  @Post('txt-to-pdf')
  @UseInterceptors(FileInterceptor('file', {
    limits: {
      fileSize: 50 * 1024 * 1024, // 50MB
    }
  }))
  async txtToPdf(
    @UploadedFile() file: Express.Multer.File,
    @Res() res: Response,
  ) {
    console.log(`[DOCUMENT] Text-to-PDF request received - File: ${file?.originalname}`);
    
    if (!file) {
      console.error('[DOCUMENT] Error: No file uploaded');
      return res.status(400).json({ message: 'No file uploaded' });
    }

    if (!file.buffer || file.buffer.length === 0) {
      console.error('[DOCUMENT] Error: File is empty');
      return res.status(400).json({ message: 'File is empty' });
    }

    try {
      console.log(`[DOCUMENT] Starting txt-to-pdf conversion: ${file.originalname}, Size: ${file.buffer.length} bytes`);
      
      // Check file type
      const fileExtension = file.originalname.toLowerCase().split('.').pop();
      
      // PDF check - if PDF, just return it as is (it's already a PDF)
      if (fileExtension === 'pdf' || file.mimetype === 'application/pdf') {
        console.log('[DOCUMENT] PDF file detected - returning as is since output is PDF');
        res.set({
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename=converted.pdf',
        });
        return res.send(file.buffer);
      }

      let pdfBuffer: Buffer;

      if (fileExtension === 'docx' || file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        // Word file
        console.log('[DOCUMENT] Detected Word file, extracting text...');
        try {
          pdfBuffer = await this.documentService.docxToPdf(file.buffer);
          console.log('[DOCUMENT] DOCX conversion successful');
        } catch (error) {
          console.error('[DOCUMENT] DOCX conversion error:', error.message);
          return res.status(400).json({ message: `DOCX conversion failed: ${error.message}` });
        }
      } else if (fileExtension === 'txt' || file.mimetype === 'text/plain') {
        // Text file
        try {
          const textContent = file.buffer.toString('utf-8');
          if (!textContent.trim()) {
            return res.status(400).json({ message: 'Text file is empty' });
          }
          pdfBuffer = await this.documentService.txtToPdf(textContent);
          console.log('[DOCUMENT] TXT conversion successful');
        } catch (error) {
          console.error('[DOCUMENT] TXT conversion error:', error.message);
          return res.status(400).json({ message: `TXT conversion failed: ${error.message}` });
        }
      } else {
        console.error(`[DOCUMENT] Unsupported format: ${fileExtension}`);
        return res.status(400).json({
          message: `Unsupported file format: ${fileExtension}. Supported formats: txt, docx, pdf`
        });
      }

      console.log(`[DOCUMENT] PDF conversion successful, buffer size: ${pdfBuffer.length} bytes`);

      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename=converted.pdf',
      });

      res.send(pdfBuffer);
    } catch (error) {
      console.error('[DOCUMENT] PDF conversion failed:', error);
      return res.status(500).json({
        message: 'Conversion failed',
        error: error.message
      });
    }
  }
}

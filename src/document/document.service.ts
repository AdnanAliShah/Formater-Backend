import { Injectable } from '@nestjs/common';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import sharp from 'sharp';
import * as mammoth from 'mammoth';

@Injectable()
export class DocumentService {

  async imagesToPdf(files: Express.Multer.File[]): Promise<Buffer> {
    const pdfDoc = await PDFDocument.create();

    for (const file of files) {
      let image;
      const supportedImageFormats = [
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/gif',
        'image/tiff',
      ];

      try {
        if (
          !supportedImageFormats.includes(file.mimetype) &&
          !file.originalname.toLowerCase().match(/\.(jpg|jpeg|png|webp|gif|tiff)$/i)
        ) {
          throw new Error(`Unsupported image format: ${file.originalname}`);
        }

        const pngBuffer = await sharp(file.buffer).png().toBuffer();
        image = await pdfDoc.embedPng(pngBuffer);
      } catch (error) {
        throw new Error(
          `Failed to process image ${file.originalname}: ${error.message}`,
        );
      }

      const page = pdfDoc.addPage([image.width, image.height]);
      page.drawImage(image, {
        x: 0,
        y: 0,
        width: image.width,
        height: image.height,
      });
    }

    return Buffer.from(await pdfDoc.save());
  }

  async txtToPdf(text: string): Promise<Buffer> {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage();
    const { height, width } = page.getSize();

    // Use a standard font that doesn't require external files
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontSize = 11;
    const lineHeight = fontSize + 4;
    const margin = 50;
    const maxWidth = width - 2 * margin;

    // Clean text: replace problematic characters with safe alternatives
    let cleanText = text
      .replace(/\t/g, '    ') // Replace tabs with spaces
      .replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F]/g, ''); // Remove other control characters except newlines and carriage returns

    // Split text into lines and handle word wrapping
    const lines = cleanText.split('\n');
    const wrappedLines: string[] = [];

    for (const line of lines) {
      if (line.trim() === '') {
        wrappedLines.push('');
      } else {
        const words = line.split(' ');
        let currentLine = '';

        for (const word of words) {
          const testLine = currentLine ? `${currentLine} ${word}` : word;
          const width_of_text = font.widthOfTextAtSize(testLine, fontSize);

          if (width_of_text > maxWidth && currentLine) {
            wrappedLines.push(currentLine);
            currentLine = word;
          } else {
            currentLine = testLine;
          }
        }

        if (currentLine) {
          wrappedLines.push(currentLine);
        }
      }
    }

    // Draw text on the page
    let yPosition = height - margin;

    for (const line of wrappedLines) {
      if (yPosition < margin) {
        // Create a new page if we run out of space
        const newPage = pdfDoc.addPage();
        yPosition = newPage.getHeight() - margin;
      }

      page.drawText(line, {
        x: margin,
        y: yPosition,
        size: fontSize,
        font: font,
      });

      yPosition -= lineHeight;
    }

    return Buffer.from(await pdfDoc.save());
  }

  async docxToPdf(buffer: Buffer): Promise<Buffer> {
    try {
      // Extract text from Word file
      const result = await mammoth.extractRawText({ buffer });
      const text = result.value;

      if (!text || text.trim() === '') {
        throw new Error('Word file contains no extractable text');
      }

      // Convert extracted text to PDF using the same logic as txtToPdf
      return await this.txtToPdf(text);
    } catch (error) {
      throw new Error(`Failed to process Word file: ${error.message}`);
    }
  }
}


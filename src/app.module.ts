import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TestController } from './test/test.controller';
import { ImageModule } from './image/image.module';
import { DataModule } from './data/data.module';
import { DocumentModule } from './document/document.module';
import { PdfModule } from './pdf/pdf.module';

@Module({
  imports: [ImageModule, DataModule, DocumentModule, PdfModule],
  controllers: [AppController, TestController],
  providers: [AppService],
})
export class AppModule {}

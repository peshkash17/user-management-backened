import { Module } from '@nestjs/common';
import { PdfService } from './pdf.service';
import { PdfController } from './pdf.controller';
import { MulterModule } from '@nestjs/platform-express';
import { PrismaModule } from 'prisma/prisma.module';
import { memoryStorage } from 'multer';

@Module({
  imports: [
    PrismaModule, 
    MulterModule.register({
      storage: memoryStorage(), // Use memory storage for file buffer access
      limits: {
        fileSize: 50 * 1024 * 1024, // 50MB limit to match PDF processing
      },
      fileFilter: (req, file, callback) => {
        if (file.mimetype === 'application/pdf') {
          callback(null, true);
        } else {
          callback(new Error('Only PDF files are allowed'), false);
        }
      },
    })
  ],
  controllers: [PdfController],
  providers: [PdfService],
  exports: [PdfService], // For use in other modules like Quiz/Chat
})
export class PdfModule {}
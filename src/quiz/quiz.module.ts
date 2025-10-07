import { Module } from '@nestjs/common';
import { QuizService } from './quiz.service';
import { QuizController } from './quiz.controller';
import { PdfModule } from '../pdf/pdf.module';
import { PrismaModule } from 'prisma/prisma.module';

@Module({
  imports: [PrismaModule, PdfModule],
  controllers: [QuizController],
  providers: [QuizService],
  exports: [QuizService],
})
export class QuizModule {}
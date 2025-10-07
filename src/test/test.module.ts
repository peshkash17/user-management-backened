import { Module } from '@nestjs/common';
import { PdfModule } from '../pdf/pdf.module';
import { QuizModule } from '../quiz/quiz.module';
import { ChatModule } from '../chat/chat.module';
import { YoutubeModule } from '../youtube/youtube.module';
import { PrismaModule } from '../../prisma/prisma.module';
import { TestController } from './test.controller';

@Module({
  imports: [PrismaModule, PdfModule, QuizModule, ChatModule, YoutubeModule],
  controllers: [TestController],
})
export class TestModule {}
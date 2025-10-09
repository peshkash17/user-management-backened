import { Controller, Get, Post, Body } from '@nestjs/common';
import { Public } from '../decorators/public.decorator';
import { PdfService } from '../pdf/pdf.service';
import { QuizService } from '../quiz/quiz.service';
import { ChatService } from '../chat/chat.service';
import { YoutubeService } from '../youtube/youtube.service';
import { PrismaService } from '../prisma/prisma.service';

@Controller('test')
@Public() // Make all endpoints in this controller public
export class TestController {
  constructor(
    private pdfService: PdfService,
    private quizService: QuizService,
    private chatService: ChatService,
    private youtubeService: YoutubeService,
    private prisma: PrismaService,
  ) {}

  @Get('health')
  getHealth() {
    return {
      status: 'ok',
      message: 'Backend is running successfully!',
      timestamp: new Date().toISOString(),
    };
  }

  @Post('create-test-user')
  async createTestUser() {
    const testUserId = 'test_user_123';
    const testEmail = 'test@example.com';
    
    try {
      // Check if user already exists
      const existingUser = await this.prisma.user.findUnique({
        where: { id: testUserId }
      });
      
      if (existingUser) {
        return {
          message: 'Test user already exists',
          user: existingUser
        };
      }
      
      // Create test user
      const user = await this.prisma.user.create({
        data: {
          id: testUserId,
          email: testEmail,
        }
      });
      
      return {
        message: 'Test user created successfully!',
        user
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      return {
        message: 'Error creating test user',
        error: errorMessage
      };
    }
  }

  @Get('seed-pdfs')
  async seedPdfs() {
    try {
      // Seed the PDFs (this will add them to database if they don't exist)
      await this.pdfService.seedPdfs();
      
      return {
        message: 'PDFs seeded successfully!',
        count: 5
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      return {
        message: 'Error seeding PDFs',
        error: errorMessage
      };
    }
  }

  @Get('pdf/list')
  async listPdfs() {
    try {
      const testUserId = 'test_user_123';
      const pdfs = await this.pdfService.list(testUserId);
      return {
        message: 'PDFs retrieved successfully',
        pdfs
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      return {
        message: 'Error retrieving PDFs',
        error: errorMessage
      };
    }
  }

  // @Post('quiz/generate')
  // async generateTestQuiz(@Body() body: { type: 'MCQ' | 'SAQ' | 'LAQ', count: number, pdfIds: string[] }) {
  //   try {
  //     const testUserId = 'test_user_123';
  //     return await this.quizService.generate(body.type, body.count, body.pdfIds, testUserId);
  //   } catch (error) {
  //     return {
  //       message: 'Error generating quiz',
  //       error: error.message
  //     };
  //   }
  // }

  @Post('chat/query')
  async testChat(@Body() body: { message: string, pdfIds: string[] }) {
    try {
      const testUserId = 'test_user_123';
      return await this.chatService.query(body.message, body.pdfIds, null, testUserId);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      return {
        message: 'Error processing chat query',
        error: errorMessage
      };
    }
  }

  @Post('youtube/recommend')
  async testYoutube(@Body() body: { pdfIds: string[] }) {
    try {
      return await this.youtubeService.recommend(body.pdfIds);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      return {
        message: 'Error getting YouTube recommendations',
        error: errorMessage
      };
    }
  }
}
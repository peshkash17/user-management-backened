import {
  Controller,
  Post,
  Body,
  Req,
  Request,
  BadRequestException,
  Get,
  Param,
  NotFoundException,
} from '@nestjs/common';
import { QuizService } from './quiz.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  ApiTags,
  ApiOperation,
  ApiBody,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
import {
  IsNumber,
  IsBoolean,
  IsArray,
  IsString,
  Min,
  ValidateNested,
  IsObject,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';

class QuestionTypesDto {
  @IsBoolean()
  MCQ!: boolean;

  @IsBoolean()
  SAQ!: boolean;

  @IsBoolean()
  LAQ!: boolean;
}

class GenerateQuizDto {
  @IsNumber()
  @Min(1, { message: 'Count must be greater than 0' })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      const parsed = parseInt(value, 10);
      return isNaN(parsed) ? value : parsed;
    }
    return value;
  })
  count!: number;

  @ValidateNested()
  @Type(() => QuestionTypesDto)
  types!: QuestionTypesDto;

  @IsArray()
  @IsString({ each: true })
  pdfIds!: string[];
}

class SubmitQuizDto {
  @IsString()
  attemptId!: string;

  @IsObject()
  answers!: Record<string, string>;
}

class QuizAttemptDto {
  id!: string;
  userId!: string;
  score!: number;
  createdAt!: string;
}

@ApiTags('Quiz')
@Controller('quiz')
export class QuizController {
  constructor(
    private quizService: QuizService,
    private prisma: PrismaService,
  ) {}

  @Post('generate')
  @ApiOperation({ summary: 'Generate a quiz from selected PDFs' })
  @ApiBody({ type: GenerateQuizDto })
  @ApiResponse({ status: 201, description: 'Quiz generated successfully' })
  async generateQuiz(@Body() body: GenerateQuizDto, @Request() req: any) {
    const userId = req.user.id;

    console.log('📊 Quiz generation request:', {
      count: body.count,
      countType: typeof body.count,
      types: body.types,
      pdfIds: body.pdfIds,
    });

    // Additional business logic validation
    if (!body.types.MCQ && !body.types.SAQ && !body.types.LAQ) {
      throw new BadRequestException(
        'At least one question type must be selected',
      );
    }

    return await this.quizService.generate(
      body.count,
      body.types,
      body.pdfIds,
      userId,
    );
  }

  @Post('submit')
  @ApiOperation({ summary: 'Submit a quiz attempt' })
  @ApiBody({ type: SubmitQuizDto })
  @ApiResponse({ status: 201, description: 'Quiz submitted successfully' })
  async submitQuiz(@Body() body: SubmitQuizDto, @Request() req: any) {
    const userId = req.user.id;

    console.log('📋 Quiz submission request:', {
      attemptId: body.attemptId,
      attemptIdType: typeof body.attemptId,
      answersCount: body.answers ? Object.keys(body.answers).length : 0,
      bodyKeys: Object.keys(body),
    });

    if (!body.attemptId) {
      throw new BadRequestException('Attempt ID is required');
    }
    const result = await this.quizService.submit(
      body.attemptId,
      body.answers,
      userId,
    );
    return { attemptId: body.attemptId };
  }

  @Get('attempt/:id')
  @ApiOperation({ summary: 'Get details of a quiz attempt' })
  @ApiParam({ name: 'id', description: 'Quiz attempt ID' })
  @ApiResponse({
    status: 200,
    description: 'Quiz attempt details',
    type: QuizAttemptDto,
  })
  async getAttempt(@Param('id') attemptId: string, @Request() req: any) {
    const userId = req.user.id;
    const attempt = await this.prisma.quizAttempt.findUnique({
      where: { id: attemptId, userId },
    });
    if (!attempt) {
      throw new NotFoundException('Quiz attempt not found');
    }
    return attempt;
  }

  @Get('attempt/:id/detailed')
  @ApiOperation({
    summary:
      'Get detailed analysis of a quiz attempt with breakdown by topic and question type',
  })
  @ApiParam({ name: 'id', description: 'Quiz attempt ID' })
  @ApiResponse({ status: 200, description: 'Detailed quiz attempt analysis' })
  async getAttemptDetailed(
    @Param('id') attemptId: string,
    @Request() req: any,
  ) {
    const userId = req.user.id;
    const attempt = await this.prisma.quizAttempt.findUnique({
      where: { id: attemptId, userId },
    });

    if (!attempt) {
      throw new NotFoundException('Quiz attempt not found');
    }

    const questions = Array.isArray(attempt.questions)
      ? (attempt.questions as any[])
      : [];
    const answers = (attempt.answers as Record<string, string>) || {};
    const results = Array.isArray(attempt.results)
      ? (attempt.results as any[])
      : [];

    // Analyze performance by topic
    const topicBreakdown = new Map();
    const typeBreakdown = {
      MCQ: { total: 0, correct: 0 },
      SAQ: { total: 0, correct: 0 },
      LAQ: { total: 0, correct: 0 },
    };

    questions.forEach((question) => {
      const result = results.find((r) => r.questionId === question.id);
      const isCorrect = result ? result.isCorrect : false;

      // Topic breakdown
      if (question.topic) {
        if (!topicBreakdown.has(question.topic)) {
          topicBreakdown.set(question.topic, { total: 0, correct: 0 });
        }
        const topicStats = topicBreakdown.get(question.topic);
        topicStats.total++;
        if (isCorrect) topicStats.correct++;
      }

      // Type breakdown
      const type = question.type?.toUpperCase();
      if (type && typeBreakdown[type]) {
        typeBreakdown[type].total++;
        if (isCorrect) typeBreakdown[type].correct++;
      }
    });

    return {
      attempt: {
        id: attempt.id,
        score: attempt.score,
        createdAt: attempt.createdAt,
        totalQuestions: questions.length,
      },
      topicBreakdown: Array.from(topicBreakdown.entries()).map(
        ([topic, stats]) => ({
          topic,
          total: stats.total,
          correct: stats.correct,
          percentage:
            stats.total > 0
              ? Math.round((stats.correct / stats.total) * 100)
              : 0,
        }),
      ),
      typeBreakdown: Object.entries(typeBreakdown).map(([type, stats]) => ({
        type,
        total: stats.total,
        correct: stats.correct,
        percentage:
          stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
      })),
      results: results,
    };
  }

  @Get('attempts/user')
  @ApiOperation({ summary: 'Get all quiz attempts for the current user' })
  @ApiResponse({ status: 200, description: 'User quiz attempts' })
  async getUserAttempts(@Request() req: any) {
    const userId = req.user.id;
    const attempts = await this.prisma.quizAttempt.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        score: true,
        createdAt: true,
        questions: true,
        answers: true,
        results: true,
      },
    });

    return attempts.map((attempt) => {
      const questions = Array.isArray(attempt.questions)
        ? (attempt.questions as any[])
        : [];
      const topics = [
        ...new Set(questions.map((q) => q.topic).filter(Boolean)),
      ];

      return {
        id: attempt.id,
        score: Math.round(attempt.score),
        createdAt: attempt.createdAt,
        totalQuestions: questions.length,
        topics,
      };
    });
  }
}

import { Controller, Post, Body, Req, Request, BadRequestException, Get, Param, NotFoundException } from '@nestjs/common';
import { QuizService } from './quiz.service';
import { PrismaService } from '../prisma/prisma.service';
import { ApiTags, ApiOperation, ApiBody, ApiResponse, ApiParam } from '@nestjs/swagger';
import { IsNumber, IsBoolean, IsArray, IsString, Min, ValidateNested, IsObject } from 'class-validator';
import { Type, Transform } from 'class-transformer';

class QuestionTypesDto {
  @IsBoolean()
  MCQ: boolean;
  
  @IsBoolean()
  SAQ: boolean;
  
  @IsBoolean()
  LAQ: boolean;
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
  count: number;
  
  @ValidateNested()
  @Type(() => QuestionTypesDto)
  types: QuestionTypesDto;
  
  @IsArray()
  @IsString({ each: true })
  pdfIds: string[];
}

class SubmitQuizDto {
  @IsString()
  attemptId: string;
  
  @IsObject()
  answers: Record<string, string>;
}

class QuizAttemptDto {
  id: string;
  userId: string;
  score: number;
  createdAt: string;
}

@ApiTags('Quiz')
@Controller('quiz')
export class QuizController {
  constructor(
    private quizService: QuizService,
    private prisma: PrismaService
  ) {}

  @Post('generate')
  @ApiOperation({ summary: 'Generate a quiz from selected PDFs' })
  @ApiBody({ type: GenerateQuizDto })
  @ApiResponse({ status: 201, description: 'Quiz generated successfully' })
  async generateQuiz(
    @Body() body: GenerateQuizDto,
    @Request() req: any
  ) {
    const userId = req.user.id;
    
    console.log('📊 Quiz generation request:', {
      count: body.count,
      countType: typeof body.count,
      types: body.types,
      pdfIds: body.pdfIds
    });
    
    // Additional business logic validation
    if (!body.types.MCQ && !body.types.SAQ && !body.types.LAQ) {
      throw new BadRequestException('At least one question type must be selected');
    }
    
    return await this.quizService.generate(body.count, body.types, body.pdfIds, userId);
  }

  @Post('submit')
  @ApiOperation({ summary: 'Submit a quiz attempt' })
  @ApiBody({ type: SubmitQuizDto })
  @ApiResponse({ status: 201, description: 'Quiz submitted successfully' })
  async submitQuiz(
    @Body() body: SubmitQuizDto,
    @Request() req: any
  ) {
    const userId = req.user.id;
    
    console.log('📋 Quiz submission request:', {
      attemptId: body.attemptId,
      attemptIdType: typeof body.attemptId,
      answersCount: body.answers ? Object.keys(body.answers).length : 0,
      bodyKeys: Object.keys(body)
    });
    
    if (!body.attemptId) {
      throw new BadRequestException('Attempt ID is required');
    }
    return await this.quizService.submit(body.attemptId, body.answers, userId);
  }

  @Get('attempt/:id')
  @ApiOperation({ summary: 'Get details of a quiz attempt' })
  @ApiParam({ name: 'id', description: 'Quiz attempt ID' })
  @ApiResponse({ status: 200, description: 'Quiz attempt details', type: QuizAttemptDto })
  async getAttempt(
    @Param('id') attemptId: string,
    @Request() req: any
  ) {
    const userId = req.user.id;
    const attempt = await this.prisma.quizAttempt.findUnique({
      where: { id: attemptId, userId }
    });
    if (!attempt) {
      throw new NotFoundException('Quiz attempt not found');
    }
    return attempt;
  }
}
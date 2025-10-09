import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { AttemptsDto } from './dto/attempts.dto';
import { AuthGuard } from '@nestjs/passport';

@ApiTags('User Attempts')
@Controller('attempts')
@UseGuards(AuthGuard('clerk'))
export class AttemptsController {
  constructor(private prisma: PrismaService) {}

  @Get('count')
  @ApiOperation({ summary: 'Get remaining attempts for the authenticated user' })
  @ApiResponse({ status: 200, description: 'Remaining attempts retrieved successfully.', type: AttemptsDto })
  async getRemainingAttempts(@Req() req): Promise<AttemptsDto> {
    const userId = req.user.id; // get user id from request

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        remainingChats: true,
        remainingQuizzes: true,
        remainingPdfs: true,
        remainingVideos: true,
      },
    });

    if (!user) {
      throw new Error('User not found');
    }

    return {
      remainingChats: user.remainingChats,
      remainingQuizzes: user.remainingQuizzes,
      remainingPdfs: user.remainingPdfs,
      remainingVideos: user.remainingVideos,
    };
  }
}

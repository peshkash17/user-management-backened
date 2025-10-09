import { Controller, Get, Req, Query, Param } from '@nestjs/common';
import { ProgressService } from './progress.service';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam } from '@nestjs/swagger';
import { 
  DashboardStatsDto, 
  QuickStatsDto, 
  TopicPerformanceResponseDto, 
  HistoryResponseDto, 
  RecommendationsResponseDto 
} from './dto/dashboard.dto';

@ApiTags('Progress')
@Controller('progress')
export class ProgressController {
  constructor(private service: ProgressService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get comprehensive dashboard data with statistics, topic performance, and recommendations' })
  @ApiResponse({ status: 200, description: 'Dashboard data retrieved successfully', type: DashboardStatsDto })
  async dashboard(@Req() req): Promise<DashboardStatsDto> {
    return this.service.dashboard(req.user.id);
  }

  @Get('legacy-dashboard')
  @ApiOperation({ summary: 'Get legacy dashboard format for backward compatibility' })
  @ApiResponse({ status: 200, description: 'Legacy dashboard data retrieved successfully' })
  async legacyDashboard(@Req() req) {
    return this.service.legacyDashboard(req.user.id);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get quick statistics overview' })
  @ApiResponse({ status: 200, description: 'Statistics retrieved successfully', type: QuickStatsDto })
  async getStats(@Req() req): Promise<QuickStatsDto> {
    const dashboard = await this.service.dashboard(req.user.id);
    return {
      totalQuizzes: dashboard.totalQuizzes,
      averageScore: dashboard.averageScore,
      totalQuestionsAnswered: dashboard.totalQuestionsAnswered,
      topicsCovered: dashboard.topicsCovered,
      latestScore: dashboard.latestAttempt?.score || 0
    };
  }

  @Get('topics')
  @ApiOperation({ summary: 'Get detailed topic-wise performance' })
  @ApiResponse({ status: 200, description: 'Topic performance data retrieved successfully', type: TopicPerformanceResponseDto })
  @ApiQuery({ name: 'limit', required: false, description: 'Limit number of topics returned' })
  async getTopicPerformance(@Req() req, @Query('limit') limit?: string): Promise<TopicPerformanceResponseDto> {
    const dashboard = await this.service.dashboard(req.user.id);
    const limitNum = limit ? parseInt(limit, 10) : undefined;
    return {
      topics: limitNum ? dashboard.topicPerformance.slice(0, limitNum) : dashboard.topicPerformance,
      recommendations: dashboard.recommendations
    };
  }

  @Get('history')
  @ApiOperation({ summary: 'Get recent quiz attempt history' })
  @ApiResponse({ status: 200, description: 'Quiz history retrieved successfully', type: HistoryResponseDto })
  @ApiQuery({ name: 'limit', required: false, description: 'Limit number of attempts returned' })
  async getHistory(@Req() req, @Query('limit') limit?: string): Promise<HistoryResponseDto> {
    const dashboard = await this.service.dashboard(req.user.id);
    const limitNum = limit ? parseInt(limit, 10) : 10;
    return {
      recentAttempts: dashboard.recentHistory.slice(0, limitNum),
      totalAttempts: dashboard.totalQuizzes
    };
  }

  @Get('recommendations')
  @ApiOperation({ summary: 'Get personalized learning recommendations' })
  @ApiResponse({ status: 200, description: 'Recommendations retrieved successfully', type: RecommendationsResponseDto })
  async getRecommendations(@Req() req): Promise<RecommendationsResponseDto> {
    const dashboard = await this.service.dashboard(req.user.id);
    return {
      recommendations: dashboard.recommendations,
      weakTopics: dashboard.topicPerformance.filter(t => t.strength === 'low'),
      strongTopics: dashboard.topicPerformance.filter(t => t.strength === 'high')
    };
  }

  @Get('sample-data')
  @ApiOperation({ summary: 'Get sample dashboard data for development/testing' })
  @ApiResponse({ status: 200, description: 'Sample data for testing frontend' })
  async getSampleData(): Promise<DashboardStatsDto> {
    // This endpoint returns sample data matching your frontend structure
    const sampleData: DashboardStatsDto = {
      totalQuizzes: 3,
      averageScore: 87,
      totalQuestionsAnswered: 18,
      topicsCovered: 5,
      latestAttempt: {
        id: 'sample-attempt-1',
        score: 100,
        createdAt: new Date('2024-10-07T18:14:00Z'),
        questionBreakdown: {
          total: 6,
          correct: 6,
          wrong: 0,
          mcq: { total: 2, correct: 2 },
          saq: { total: 2, correct: 2 },
          laq: { total: 2, correct: 2 }
        },
        topics: ['SI Units', 'Significant Figures', 'Dimensional Analysis']
      },
      overallStats: {
        totalQuizzes: 3,
        averageScore: 87,
        totalQuestionsAnswered: 18,
        topicsCovered: 5
      },
      topicPerformance: [
        {
          topic: 'Significant Figures',
          attempts: 2,
          mastery: 20,
          correctAnswers: 2,
          totalAnswers: 2,
          strength: 'low'
        },
        {
          topic: 'The International System of Units',
          attempts: 1,
          mastery: 10,
          correctAnswers: 1,
          totalAnswers: 1,
          strength: 'low'
        },
        {
          topic: 'Units and Measurement',
          attempts: 1,
          mastery: 10,
          correctAnswers: 1,
          totalAnswers: 1,
          strength: 'low'
        }
      ],
      recentHistory: [
        {
          id: 'sample-attempt-1',
          score: 100,
          createdAt: new Date('2024-10-07T18:14:00Z'),
          questionBreakdown: {
            total: 6,
            correct: 6,
            wrong: 0,
            mcq: { total: 2, correct: 2 },
            saq: { total: 2, correct: 2 },
            laq: { total: 2, correct: 2 }
          },
          topics: ['SI Units', 'Significant Figures', 'Dimensional Analysis']
        },
        {
          id: 'sample-attempt-2',
          score: 83,
          createdAt: new Date('2024-10-06T15:22:00Z'),
          questionBreakdown: {
            total: 6,
            correct: 5,
            wrong: 1,
            mcq: { total: 2, correct: 2 },
            saq: { total: 2, correct: 2 },
            laq: { total: 2, correct: 1 }
          },
          topics: ['Vectors', 'Calculus Basics']
        },
        {
          id: 'sample-attempt-3',
          score: 75,
          createdAt: new Date('2024-10-05T11:45:00Z'),
          questionBreakdown: {
            total: 4,
            correct: 3,
            wrong: 1,
            mcq: { total: 2, correct: 2 },
            saq: { total: 1, correct: 1 },
            laq: { total: 1, correct: 0 }
          },
          topics: ['Kinematics', 'Motion']
        }
      ],
      recommendations: [
        'Keep practicing these topics to build mastery! Aim for 70%+ mastery score by attempting more questions.',
        'Need improvement in: Significant Figures, The International System of Units',
        'Try more questions in topics you haven\'t practiced much to build confidence.'
      ]
    };

    return sampleData;
  }
}
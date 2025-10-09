import { ApiProperty } from '@nestjs/swagger';

export class QuestionTypeBreakdownDto {
  @ApiProperty({ description: 'Total questions of this type' })
  total!: number;

  @ApiProperty({ description: 'Correct answers of this type' })
  correct!: number;
}

export class QuestionBreakdownDto {
  @ApiProperty({ description: 'Total number of questions' })
  total!: number;

  @ApiProperty({ description: 'Number of correct answers' })
  correct!: number;

  @ApiProperty({ description: 'Number of wrong answers' })
  wrong!: number;

  @ApiProperty({ description: 'MCQ breakdown', type: QuestionTypeBreakdownDto })
  mcq!: QuestionTypeBreakdownDto;

  @ApiProperty({ description: 'SAQ breakdown', type: QuestionTypeBreakdownDto })
  saq!: QuestionTypeBreakdownDto;

  @ApiProperty({ description: 'LAQ breakdown', type: QuestionTypeBreakdownDto })
  laq!: QuestionTypeBreakdownDto;
}

export class TopicPerformanceDto {
  @ApiProperty({ description: 'Topic name' })
  topic!: string;

  @ApiProperty({ description: 'Number of attempts' })
  attempts!: number;

  @ApiProperty({ description: 'Mastery percentage (0-100)' })
  mastery!: number;

  @ApiProperty({ description: 'Number of correct answers' })
  correctAnswers!: number;

  @ApiProperty({ description: 'Total number of answers' })
  totalAnswers!: number;

  @ApiProperty({ description: 'Strength level', enum: ['high', 'medium', 'low'] })
  strength?: 'high' | 'medium' | 'low';
}

export class RecentAttemptDto {
  @ApiProperty({ description: 'Quiz attempt ID' })
  id!: string;

  @ApiProperty({ description: 'Score percentage' })
  score!: number;

  @ApiProperty({ description: 'Attempt date' })
  createdAt!: Date;

  @ApiProperty({ description: 'Question breakdown', type: QuestionBreakdownDto })
  questionBreakdown!: QuestionBreakdownDto;

  @ApiProperty({ description: 'Topics covered', type: [String] })
  topics!: string[];
}

export class OverallStatsDto {
  @ApiProperty({ description: 'Total number of quizzes taken' })
  totalQuizzes!: number;

  @ApiProperty({ description: 'Average score across all quizzes' })
  averageScore!: number;

  @ApiProperty({ description: 'Total questions answered' })
  totalQuestionsAnswered!: number;

  @ApiProperty({ description: 'Number of unique topics covered' })
  topicsCovered!: number;
}

export class DashboardStatsDto {
  @ApiProperty({ description: 'Total number of quizzes taken' })
  totalQuizzes!: number;

  @ApiProperty({ description: 'Average score across all quizzes' })
  averageScore!: number;

  @ApiProperty({ description: 'Total questions answered' })
  totalQuestionsAnswered!: number;

  @ApiProperty({ description: 'Number of unique topics covered' })
  topicsCovered!: number;

  @ApiProperty({ description: 'Latest quiz attempt', type: RecentAttemptDto, required: false })
  latestAttempt?: RecentAttemptDto;

  @ApiProperty({ description: 'Overall statistics', type: OverallStatsDto })
  overallStats!: OverallStatsDto;

  @ApiProperty({ description: 'Topic-wise performance', type: [TopicPerformanceDto] })
  topicPerformance!: TopicPerformanceDto[];

  @ApiProperty({ description: 'Recent quiz history', type: [RecentAttemptDto] })
  recentHistory!: RecentAttemptDto[];

  @ApiProperty({ description: 'Learning recommendations', type: [String] })
  recommendations!: string[];
}

export class QuickStatsDto {
  @ApiProperty({ description: 'Total number of quizzes taken' })
  totalQuizzes!: number;

  @ApiProperty({ description: 'Average score across all quizzes' })
  averageScore!: number;

  @ApiProperty({ description: 'Total questions answered' })
  totalQuestionsAnswered!: number;

  @ApiProperty({ description: 'Number of unique topics covered' })
  topicsCovered!: number;

  @ApiProperty({ description: 'Latest quiz score' })
  latestScore!: number;
}

export class TopicPerformanceResponseDto {
  @ApiProperty({ description: 'Topic performance data', type: [TopicPerformanceDto] })
  topics!: TopicPerformanceDto[];

  @ApiProperty({ description: 'Learning recommendations', type: [String] })
  recommendations!: string[];
}

export class HistoryResponseDto {
  @ApiProperty({ description: 'Recent quiz attempts', type: [RecentAttemptDto] })
  recentAttempts!: RecentAttemptDto[];

  @ApiProperty({ description: 'Total number of attempts' })
  totalAttempts!: number;
}

export class RecommendationsResponseDto {
  @ApiProperty({ description: 'Personalized recommendations', type: [String] })
  recommendations!: string[];

  @ApiProperty({ description: 'Topics needing improvement', type: [TopicPerformanceDto] })
  weakTopics!: TopicPerformanceDto[];

  @ApiProperty({ description: 'Strong performing topics', type: [TopicPerformanceDto] })
  strongTopics!: TopicPerformanceDto[];
}
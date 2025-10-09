import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { 
  DashboardStatsDto, 
  QuestionBreakdownDto, 
  TopicPerformanceDto, 
  RecentAttemptDto,
  QuestionTypeBreakdownDto
} from './dto/dashboard.dto';

@Injectable()
export class ProgressService {
  constructor(private prisma: PrismaService) {}

  async dashboard(userId: string): Promise<DashboardStatsDto> {
    // Get all quiz attempts with detailed questions
    const attempts = await this.prisma.quizAttempt.findMany({ 
      where: { userId }, 
      orderBy: { createdAt: 'desc' }
    });

    // Get topic-wise progress
    const topicProgress = await this.prisma.progress.findMany({ 
      where: { userId },
      orderBy: { strength: 'desc' }
    });

    if (attempts.length === 0) {
      return {
        totalQuizzes: 0,
        averageScore: 0,
        totalQuestionsAnswered: 0,
        topicsCovered: 0,
        overallStats: {
          totalQuizzes: 0,
          averageScore: 0,
          totalQuestionsAnswered: 0,
          topicsCovered: 0,
        },
        topicPerformance: [],
        recentHistory: [],
        recommendations: ['Start taking quizzes to track your progress!']
      };
    }

    // Calculate overall statistics
    const totalQuizzes = attempts.length;
    const averageScore = attempts.reduce((sum, attempt) => sum + attempt.score, 0) / totalQuizzes;
    
    // Calculate total questions answered and extract topics
    let totalQuestionsAnswered = 0;
    const allTopics = new Set<string>();
    
    const recentHistory: RecentAttemptDto[] = attempts.slice(0, 10).map(attempt => {
      const questions = Array.isArray(attempt.questions) ? attempt.questions as any[] : [];
      const answers = attempt.answers as Record<string, string> || {};
      const results = Array.isArray(attempt.results) ? attempt.results as any[] : undefined;
      
      // Count questions by type and correctness
      const questionBreakdown = this.calculateQuestionBreakdown(questions, answers, results);
      totalQuestionsAnswered += questions.length;
      
      // Extract topics from questions
      const attemptTopics = questions.map(q => q.topic).filter(Boolean);
      attemptTopics.forEach(topic => allTopics.add(topic));
      
      return {
        id: attempt.id,
        score: Math.round(attempt.score),
        createdAt: attempt.createdAt,
        questionBreakdown,
        topics: attemptTopics
      };
    });

    // Calculate topic performance
    const topicPerformance = await this.calculateTopicPerformance(userId, topicProgress, attempts);
    
    // Generate recommendations
    const recommendations = this.generateRecommendations(topicPerformance, averageScore);

    const overallStats = {
      totalQuizzes,
      averageScore: Math.round(averageScore),
      totalQuestionsAnswered,
      topicsCovered: allTopics.size,
    };

    return {
      totalQuizzes,
      averageScore: Math.round(averageScore),
      totalQuestionsAnswered,
      topicsCovered: allTopics.size,
      latestAttempt: recentHistory[0],
      overallStats,
      topicPerformance,
      recentHistory,
      recommendations
    };
  }

  private calculateQuestionBreakdown(questions: any[], answers: Record<string, string>, attemptResults?: any[]): QuestionBreakdownDto {
    const breakdown: QuestionBreakdownDto = {
      total: questions.length,
      correct: 0,
      wrong: 0,
      mcq: { total: 0, correct: 0 },
      saq: { total: 0, correct: 0 },
      laq: { total: 0, correct: 0 }
    };

    questions.forEach(question => {
      const userAnswer = answers[question.id];
      const isCorrect = this.isAnswerCorrect(question, userAnswer, attemptResults);
      
      if (isCorrect) breakdown.correct++;
      else breakdown.wrong++;

      // Count by question type
      const type = question.type?.toLowerCase();
      if (type === 'mcq') {
        breakdown.mcq.total++;
        if (isCorrect) breakdown.mcq.correct++;
      } else if (type === 'saq') {
        breakdown.saq.total++;
        if (isCorrect) breakdown.saq.correct++;
      } else if (type === 'laq') {
        breakdown.laq.total++;
        if (isCorrect) breakdown.laq.correct++;
      }
    });

    return breakdown;
  }

  private isAnswerCorrect(question: any, userAnswer: string, attemptResults?: any[]): boolean {
    if (!userAnswer) return false;
    
    // If we have stored evaluation results, use those
    if (attemptResults) {
      const result = attemptResults.find(r => r.questionId === question.id);
      if (result) {
        return result.isCorrect;
      }
    }
    
    // Fallback logic for older data without stored results
    if (question.type === 'MCQ') {
      return userAnswer === question.correctAnswer;
    }
    
    // For SAQ and LAQ without stored results, assume answered if non-empty
    // This is a simplified fallback - in practice, you'd re-evaluate or mark as unknown
    return userAnswer.length > 0;
  }

  private async calculateTopicPerformance(userId: string, topicProgress: any[], attempts: any[]): Promise<TopicPerformanceDto[]> {
    const topicStats = new Map<string, { correct: number; total: number; attempts: number }>();
    
    // Analyze all attempts to get topic-specific performance
    attempts.forEach(attempt => {
      const questions = Array.isArray(attempt.questions) ? attempt.questions as any[] : [];
      const answers = attempt.answers as Record<string, string> || {};
      const results = Array.isArray(attempt.results) ? attempt.results as any[] : undefined;
      
      questions.forEach(question => {
        if (!question.topic) return;
        
        const topic = question.topic;
        const isCorrect = this.isAnswerCorrect(question, answers[question.id], results);
        
        if (!topicStats.has(topic)) {
          topicStats.set(topic, { correct: 0, total: 0, attempts: 0 });
        }
        
        const stats = topicStats.get(topic)!;
        stats.total++;
        if (isCorrect) stats.correct++;
      });
    });

    // Count unique attempts per topic
    const topicAttempts = new Map<string, Set<string>>();
    attempts.forEach(attempt => {
      const questions = Array.isArray(attempt.questions) ? attempt.questions as any[] : [];
      questions.forEach(question => {
        if (question.topic) {
          if (!topicAttempts.has(question.topic)) {
            topicAttempts.set(question.topic, new Set());
          }
          topicAttempts.get(question.topic)!.add(attempt.id);
        }
      });
    });

    // Combine with progress data and calculate performance
    const performance: TopicPerformanceDto[] = [];
    
    // Add topics from progress data
    topicProgress.forEach(progress => {
      const stats = topicStats.get(progress.topic);
      const attemptCount = topicAttempts.get(progress.topic)?.size || progress.attempts;
      
      performance.push({
        topic: progress.topic,
        attempts: attemptCount,
        mastery: Math.round(progress.strength),
        correctAnswers: stats?.correct || 0,
        totalAnswers: stats?.total || 0,
        strength: progress.strength >= 70 ? 'high' : progress.strength >= 40 ? 'medium' : 'low'
      });
    });

    // Add topics that don't have progress entries yet
    topicStats.forEach((stats, topic) => {
      if (!performance.find(p => p.topic === topic)) {
        const attemptCount = topicAttempts.get(topic)?.size || 0;
        const mastery = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
        
        performance.push({
          topic,
          attempts: attemptCount,
          mastery,
          correctAnswers: stats.correct,
          totalAnswers: stats.total,
          strength: mastery >= 70 ? 'high' : mastery >= 40 ? 'medium' : 'low'
        });
      }
    });

    return performance.sort((a, b) => b.mastery - a.mastery);
  }

  private generateRecommendations(topicPerformance: TopicPerformanceDto[], averageScore: number): string[] {
    const recommendations: string[] = [];
    
    if (averageScore < 50) {
      recommendations.push("Focus on understanding fundamental concepts before attempting more quizzes.");
    } else if (averageScore < 70) {
      recommendations.push("Good progress! Try to review incorrect answers and practice more to reach 70%+ average.");
    } else if (averageScore < 85) {
      recommendations.push("Excellent work! Focus on your weaker topics to achieve mastery level.");
    } else {
      recommendations.push("Outstanding performance! Consider helping others or exploring advanced topics.");
    }

    // Topic-specific recommendations
    const weakTopics = topicPerformance.filter(t => t.mastery < 40);
    const strongTopics = topicPerformance.filter(t => t.mastery >= 70);
    
    if (weakTopics.length > 0) {
      recommendations.push(`Need improvement in: ${weakTopics.slice(0, 3).map(t => t.topic).join(', ')}`);
    }
    
    if (strongTopics.length > 0) {
      recommendations.push(`Keep up the great work in: ${strongTopics.slice(0, 2).map(t => t.topic).join(', ')}`);
    }

    // Activity-based recommendations
    const lowAttemptTopics = topicPerformance.filter(t => t.attempts < 3);
    if (lowAttemptTopics.length > 0) {
      recommendations.push("Try more questions in topics you haven't practiced much to build confidence.");
    }

    return recommendations;
  }

  // Legacy method for backward compatibility
  async legacyDashboard(userId: string) {
    const progress = await this.prisma.progress.findMany({ where: { userId } });
    const attempts = await this.prisma.quizAttempt.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 10 });
    const strengths = progress.filter(p => p.strength > 70).map(p => p.topic);
    const weaknesses = progress.filter(p => p.strength < 50).map(p => p.topic);
    return { strengths, weaknesses, progressDetails: progress, recentAttempts: attempts };
  }
}
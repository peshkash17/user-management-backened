import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProgressService {
  constructor(private prisma: PrismaService) {}

  async dashboard(userId: string) {
    const progress = await this.prisma.progress.findMany({ where: { userId } });
    const attempts = await this.prisma.quizAttempt.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 10 });
    const strengths = progress.filter(p => p.strength > 70).map(p => p.topic);
    const weaknesses = progress.filter(p => p.strength < 50).map(p => p.topic);
    return { strengths, weaknesses, progressDetails: progress, recentAttempts: attempts };
  }
}
import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AttemptsController } from './attempts.controller';

@Module({
  controllers: [AttemptsController],
  providers: [PrismaService],
})
export class UsersModule {}
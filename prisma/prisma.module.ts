import { Module, Global } from '@nestjs/common';
import { PrismaService } from '../src/prisma/prisma.service';

@Global() // Make it global so it's available everywhere without importing
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
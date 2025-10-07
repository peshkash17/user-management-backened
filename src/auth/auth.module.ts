import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClerkStrategy } from './clerk.strategy';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuthController } from './auth.controller';
import { createClerkClient } from '@clerk/backend';

@Module({
  imports: [PassportModule, ConfigModule, PrismaModule],
  providers: [
    ClerkStrategy,
    {
      provide: 'ClerkClient',
      useFactory: (configService: ConfigService) => {
        return createClerkClient({
          secretKey: configService.get('CLERK_SECRET_KEY'),
          publishableKey: configService.get('CLERK_PUBLISHABLE_KEY'),
        });
      },
      inject: [ConfigService],
    },
  ],
  controllers: [AuthController],
  exports: ['ClerkClient'], // Export in case other modules need it
})
export class AuthModule {}

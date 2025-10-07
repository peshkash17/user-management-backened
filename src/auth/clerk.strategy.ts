import { User, verifyToken } from '@clerk/backend';
import type { ClerkClient } from '@clerk/backend';
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-custom';
import { Request } from 'express';
import { PrismaService } from 'src/prisma/prisma.service';






@Injectable()
export class ClerkStrategy extends PassportStrategy(Strategy, 'clerk') {
  constructor(
    @Inject('ClerkClient')
    private readonly clerkClient: ClerkClient,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super();
  }

  async validate(req: Request): Promise<any> {
    const token = req.headers.authorization?.split(' ').pop();

    if (!token) {
      throw new UnauthorizedException('No token provided');
    }

    try {
      const tokenPayload = await verifyToken(token, {
        secretKey: this.configService.get('CLERK_SECRET_KEY'),
      });

      const clerkUser = await this.clerkClient.users.getUser(tokenPayload.sub);

      console.log('Clerk user:', clerkUser);
      // Upsert user in our database
      const user = await this.prisma.user.upsert({
        where: { id: tokenPayload.sub },
        update: {
          email: clerkUser.emailAddresses?.[0]?.emailAddress || '',
        },
        create: {
          id: tokenPayload.sub,
          email: clerkUser.emailAddresses?.[0]?.emailAddress || '',
        },
      });

      return user;
    } catch (error) {
      console.error('Clerk validation error:', error);
      throw new UnauthorizedException('Invalid token');
    }
  }
}
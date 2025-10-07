import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ClerkAuthGuard } from './clerk-auth.guard';

@Controller('auth')
export class AuthController {
  @UseGuards(ClerkAuthGuard)
  @Get('me')
  getProfile(@Req() req) {
    return {
      message: 'Protected route accessed successfully ✅',
      user: req.user,
    };
  }
}

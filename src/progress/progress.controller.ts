import { Controller, Get, Req } from '@nestjs/common';
import { ProgressService } from './progress.service';

@Controller('progress')
export class ProgressController {
  constructor(private service: ProgressService) {}

  @Get('dashboard')
  async dashboard(@Req() req) {
    return this.service.dashboard(req.user.id);
  }
}
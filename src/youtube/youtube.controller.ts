// youtube.controller.ts
import { Controller, Post, Body } from '@nestjs/common';
import { YoutubeService } from './youtube.service';
import { ApiTags, ApiOperation, ApiBody, ApiResponse } from '@nestjs/swagger';

class YoutubeRecommendDto {
  pdfIds!: string[];
  lastChatContext?: string; // optional
}

@ApiTags('YouTube')
@Controller('youtube')
export class YoutubeController {
  constructor(private service: YoutubeService) {}

  @Post('recommend')
  @ApiOperation({ summary: 'Get YouTube video recommendations based on PDFs and chat context' })
  @ApiBody({ type: YoutubeRecommendDto })
  @ApiResponse({ status: 200, description: 'Recommended videos returned successfully' })
  async recommend(@Body() body: YoutubeRecommendDto) {
    return this.service.recommend(body.pdfIds, body.lastChatContext);
  }
}
  
import { Controller, Post, Get, Body, Req } from '@nestjs/common';
import { ChatService } from './chat.service';
import { ApiTags, ApiOperation, ApiBody, ApiResponse } from '@nestjs/swagger';

class ChatQueryDto {
  message: string;
  pdfIds: string[];
  chatId?: string;
}

@ApiTags('Chat')
@Controller('chat')
export class ChatController {
  constructor(private service: ChatService) {}

  @Post('query')
  @ApiOperation({ summary: 'Send a message/query to the chat service' })
  @ApiBody({ type: ChatQueryDto })
  @ApiResponse({ status: 200, description: 'Chat response returned successfully' })
  async query(@Body() body: ChatQueryDto, @Req() req) {
    return this.service.query(body.message, body.pdfIds, body.chatId || null, req.user.id);
  }

  @Get('history')
  @ApiOperation({ summary: 'Get chat history for the user' })
  @ApiResponse({ status: 200, description: 'Chat history returned successfully' })
  async history(@Req() req) {
    return this.service.history(req.user.id);
  }
}
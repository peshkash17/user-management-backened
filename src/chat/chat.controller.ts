import { Controller, Post, Get, Body, Req, Delete, Param } from '@nestjs/common';
import { ChatService } from './chat.service';
import { ApiTags, ApiOperation, ApiBody, ApiResponse, ApiParam } from '@nestjs/swagger';
import { ChatQueryDto } from './dao/chat.dto';

@ApiTags('Chat')
@Controller('chat')
export class ChatController {
  constructor(private service: ChatService) {}

  @Post('query')
  @ApiOperation({ summary: 'Send a message/query to the chat service' })
  @ApiBody({ type: ChatQueryDto })
  @ApiResponse({
    status: 200,
    description: 'Chat response returned successfully',
  })
  async query(@Body() body: ChatQueryDto, @Req() req) {
    // Ensure pdfIds is always an array
    const pdfIds: string[] = body.pdfIds ?? [];

    return this.service.query(
      body.message,
      pdfIds,
      body.chatId || null,
      req.user.id,
    );
  }

  @Get('history')
  @ApiOperation({ summary: 'Get chat history for the user' })
  @ApiResponse({
    status: 200,
    description: 'Chat history returned successfully',
  })
  async history(@Req() req) {
    return this.service.history(req.user.id);
  }


  @Get(':chatId')
  @ApiOperation({ summary: 'Get a specific chat by ID' })
  @ApiParam({ name: 'chatId', description: 'ID of the chat to retrieve' })
  @ApiResponse({
    status: 200,
    description: 'Chat retrieved successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Chat not found or access denied',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
  })
  async getChat(@Param('chatId') chatId: string, @Req() req) {
    return this.service.getChat(chatId, req.user.id);
  }

  @Delete(':chatId')
  @ApiOperation({ summary: 'Delete a specific chat by ID' })
  @ApiParam({ name: 'chatId', description: 'ID of the chat to delete' })
  @ApiResponse({
    status: 200,
    description: 'Chat deleted successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Chat not found or access denied',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
  })
  async deleteChat(@Param('chatId') chatId: string, @Req() req) {
    return this.service.deleteChat(chatId, req.user.id);
  }
  
}

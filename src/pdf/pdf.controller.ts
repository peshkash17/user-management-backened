import { Controller, Get, Post, UploadedFile, UseInterceptors, Body, Req, Param, BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { PdfService } from './pdf.service';
import { ApiTags, ApiOperation, ApiConsumes, ApiBody, ApiParam, ApiResponse } from '@nestjs/swagger';

class UploadResponseDto {
  fileName!: string;
  url!: string;
}

class ListResponseDto {
  id!: string;
  fileName!: string;
  createdAt!: string;
}

class IngestDto {
  pdfId!: string;
}

@ApiTags('PDFs')
@Controller('pdfs')
export class PdfController {
  constructor(private service: PdfService) {}

  @Post('upload')
  @ApiOperation({ summary: 'Upload a PDF file' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'PDF file to upload', 
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
      required: ['file'],
    },
  })
  @ApiResponse({ status: 201, description: 'File uploaded successfully', type: UploadResponseDto })
  @UseInterceptors(FileInterceptor('file'))
  async upload(@UploadedFile() file: Express.Multer.File, @Req() req) {
    if (!file) {
      throw new BadRequestException('No file uploaded. Please select a PDF file to upload.');
    }
    
    if (file.mimetype !== 'application/pdf') {
      throw new BadRequestException('Invalid file type. Only PDF files are allowed.');
    }
    
    return this.service.upload(file, req.user.id);
  }

  @Get('list')
  @ApiOperation({ summary: 'Get list of all PDFs for the logged-in user' })
  @ApiResponse({ status: 200, description: 'List of PDFs', type: [ListResponseDto] })
  async list(@Req() req) {
    return this.service.list(req.user.id);
  }

  @Get('specific/:id')
  @ApiOperation({ summary: 'Get a specific PDF by ID for the logged-in user' })
  @ApiParam({ name: 'id', description: 'PDF ID' })
  @ApiResponse({ status: 200, description: 'Specific PDF details', type: ListResponseDto })
  async specific(@Param('id') id: string, @Req() req) {
    return this.service.list(req.user.id, id);
  }

  @Post('ingest')
  @ApiOperation({ summary: 'Ingest a PDF for processing' })
  @ApiBody({ description: 'PDF ID to ingest', type: IngestDto })
  @ApiResponse({ status: 200, description: 'PDF ingestion started' })
  async ingest(@Body() body: IngestDto) {
    return this.service.ingest(body.pdfId);
  }
}

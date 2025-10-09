import { ApiProperty } from '@nestjs/swagger';

export class AttemptsDto {
  @ApiProperty({ description: 'Number of chat attempts remaining' })
  remainingChats!: number;

  @ApiProperty({ description: 'Number of quiz generations remaining' })
  remainingQuizzes!: number;

  @ApiProperty({ description: 'Number of PDF uploads remaining' })
  remainingPdfs!: number;

  @ApiProperty({ description: 'Number of video conversions remaining' })
  remainingVideos!: number;
}
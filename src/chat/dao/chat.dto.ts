import { IsArray, IsOptional, IsString } from 'class-validator';

export class ChatQueryDto {
  @IsString()
  message!: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional() // makes it optional in requests
  pdfIds?: string[];

  @IsOptional()
  @IsString()
  chatId?: string;
}

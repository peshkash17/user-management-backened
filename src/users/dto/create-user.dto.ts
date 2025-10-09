import { IsString, IsEmail, IsNotEmpty, Length, IsIn, IsOptional, IsUrl, ValidateIf } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class CreateUserDto {
  @ApiProperty({ description: 'First name of the user', example: 'John' })
  @IsString()
  @IsNotEmpty()
  firstName!: string;

  @ApiProperty({ description: 'Last name of the user', example: 'Doe' })
  @IsString()
  @IsNotEmpty()
  lastName!: string;

  @ApiProperty({ description: 'Email address', example: 'john.doe@example.com' })
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @ApiProperty({ description: 'Phone number', example: '9876543210', minLength: 10, maxLength: 15 })
  @IsString()
  @IsNotEmpty()
  @Length(10, 15)
  phone!: string;

  @ApiProperty({ description: 'Address', example: '123 Main St', required: false })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiProperty({ description: 'Status of the user', example: 'active', enum: ['active', 'inactive'], required: false })
  @IsString()
  @IsIn(['active', 'inactive'])
  @IsOptional()
  status?: string;

  @ApiProperty({ description: 'Gender of the user', example: 'male', enum: ['male', 'female'] })
  @IsString()
  @IsIn(['male', 'female'])
  @IsNotEmpty()
  gender!: string;

  @ApiProperty({ description: 'Location of the user', example: 'New York', required: false })
  @IsString()
  @IsOptional()
  location?: string;

  @ApiProperty({ description: 'Profile picture URL', example: 'https://example.com/profile.jpg', required: false })
  @IsOptional()
  @ValidateIf((o) => o.profile && o.profile.trim() !== '')
  @IsUrl({}, { message: 'Profile must be a valid URL when provided' })
  @Transform(({ value }) => value === '' ? undefined : value)
  profile?: string;
}

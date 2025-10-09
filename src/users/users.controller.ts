import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
  Query,
  Res,
  UsePipes,
  ValidationPipe,
  BadRequestException,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import type { Response } from 'express';
import { Parser } from 'json2csv';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBody } from '@nestjs/swagger';

@ApiTags('Users') // Group in Swagger UI
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // @Post()
  // @UsePipes(new ValidationPipe({ transform: true }))
  // @ApiOperation({ summary: 'Create a new user' })
  // @ApiBody({ type: CreateUserDto })
  // @ApiResponse({ status: 201, description: 'User created successfully.' })
  // @ApiResponse({ status: 400, description: 'Bad Request.' })
  // async create(@Body() createUserDto: CreateUserDto) {
  //   try {
  //     const user = await this.usersService.create(createUserDto);
  //     return {
  //       success: true,
  //       data: user,
  //       message: 'User created successfully',
  //     };
  //   } catch (error) {
  //     throw new BadRequestException(error.message);
  //   }
  // }

  // @Get()
  // @ApiOperation({ summary: 'Get all users with pagination' })
  // @ApiQuery({ name: 'page', required: false })
  // @ApiQuery({ name: 'limit', required: false })
  // @ApiResponse({ status: 200, description: 'Users fetched successfully.' })
  // async findAll(@Query('page') page: number, @Query('limit') limit: number) {
  //   const { data, total } = await this.usersService.findAll(page, limit);
  //   return {
  //     success: true,
  //     data,
  //     total,
  //     message: 'Users fetched successfully',
  //   };
  // }

  // @Get('search')
  // @ApiOperation({ summary: 'Search users by query string' })
  // @ApiQuery({ name: 'query', required: true, description: 'Search term' })
  // @ApiResponse({ status: 200, description: 'Search results returned.' })
  // async search(@Query('query') query: string) {
  //   if (!query) throw new BadRequestException('Query parameter is required');
  //   const users = await this.usersService.search(query);
  //   return { success: true, data: users, message: 'Search results' };
  // }

  // @Get('export')
  // @ApiOperation({ summary: 'Export all users as CSV' })
  // @ApiResponse({ status: 200, description: 'CSV file returned.' })
  // async export(@Res() res: Response) {
  //   const users = await this.usersService.export();

  //   const fields = [
  //     '_id',
  //     'firstName',
  //     'lastName',
  //     'email',
  //     'phone',
  //     'address',
  //     'status',
  //     'gender',
  //     'location',
  //     'profile',
  //     'createdAt',
  //     'updatedAt',
  //   ];

  //   const json2csvParser = new Parser({ fields });
  //   const csv = json2csvParser.parse(users);

  //   res.header('Content-Type', 'text/csv');
  //   res.attachment('users.csv');
  //   return res.send(csv);
  // }

  // @Get(':id')
  // @ApiOperation({ summary: 'Get a user by ID' })
  // @ApiParam({ name: 'id', type: String })
  // @ApiResponse({ status: 200, description: 'User fetched successfully.' })
  // @ApiResponse({ status: 404, description: 'User not found.' })
  // async findOne(@Param('id') id: string) {
  //   const user = await this.usersService.findOne(id);
  //   return { success: true, data: user, message: 'User fetched successfully' };
  // }

  // @Put(':id')
  // @UsePipes(new ValidationPipe({ transform: true }))
  // @ApiOperation({ summary: 'Update a user by ID' })
  // @ApiParam({ name: 'id', type: String })
  // @ApiBody({ type: UpdateUserDto })
  // @ApiResponse({ status: 200, description: 'User updated successfully.' })
  // async update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
  //   const user = await this.usersService.update(id, updateUserDto);
  //   return { success: true, data: user, message: 'User updated successfully' };
  // }

  // @Delete(':id')
  // @ApiOperation({ summary: 'Delete a user by ID' })
  // @ApiParam({ name: 'id', type: String })
  // @ApiResponse({ status: 200, description: 'User deleted successfully.' })
  // async remove(@Param('id') id: string) {
  //   await this.usersService.remove(id);
  //   return { success: true, message: 'User deleted successfully' };
  // }
}

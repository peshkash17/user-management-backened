import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { AttemptsDto } from './dto/attempts.dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async getRemainingAttempts(userId: string): Promise<AttemptsDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        remainingChats: true,
        remainingQuizzes: true,
        remainingPdfs: true,
        remainingVideos: true
      }
    });

    if (!user) {
      throw new Error('User not found');
    }

    return {
      remainingChats: user.remainingChats,
      remainingQuizzes: user.remainingQuizzes,
      remainingPdfs: user.remainingPdfs,
      remainingVideos: user.remainingVideos
    };
  }

//   async create(createUserDto: CreateUserDto): Promise<User> {
//     const createdUser = new this.userModel(createUserDto);
//     return createdUser.save();
//   }

//   async findAll(page: number = 1, limit: number = 10): Promise<{ data: User[]; total: number }> {
//     const skip = (page - 1) * limit;
//     const [data, total] = await Promise.all([
//       this.userModel.find().skip(skip).limit(limit).exec(),
//       this.userModel.countDocuments(),
//     ]);
//     return { data, total };
//   }

//   async findOne(id: string): Promise<User> {
//     const user = await this.userModel.findById(id).exec();
//     if (!user) throw new NotFoundException(`User #${id} not found`);
//     return user;
//   }

//   async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
//     const user = await this.findOne(id);
//     Object.assign(user, updateUserDto);
//     return user.save();
//   }

//   async remove(id: string): Promise<User> {
//     const user = await this.findOne(id);
//     return user.deleteOne();
//   }

// async search(query: string): Promise<User[]> {
//   return this.userModel.find({
//     $or: [
//       { firstName: { $regex: query, $options: 'i' } },
//       { lastName: { $regex: query, $options: 'i' } },
//       { email: { $regex: query, $options: 'i' } },
//       // Optional: search in full name (firstName + lastName combined)
//       {
//         $expr: {
//           $regexMatch: {
//             input: { $concat: ['$firstName', ' ', '$lastName'] },
//             regex: query,
//             options: 'i'
//           }
//         }
//       }
//     ],
//   }).exec();
// }

//   async export(): Promise<User[]> {
//     return this.userModel.find().exec();
//   }
}
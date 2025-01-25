import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './entities/user.entity';
import { AuthGuard } from '@nestjs/passport';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @UseGuards(AuthGuard('jwt'))
  async createUser(@Body() createUserDto: CreateUserDto) {
    const newUser = await this.usersService.create(createUserDto);
    return newUser;
  }

  @Get()
  async getAllUsers(): Promise<User[]> {
    const users = await this.usersService.getAll();
    return users;
  }

  @Get(':id')
  async getUserById(@Param('id') id: string) {
    return this.usersService.getById(Number(id));
  }

  @Patch(':id')
  @UseGuards(AuthGuard('jwt'))
  async update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.updateById(+id, updateUserDto);
  }

  @Post(':userId/assign-role')
  @UseGuards(AuthGuard('jwt'))
  async assignRole(
    @Param('userId') userId: number,
    @Body('roleName') roleName: string,
  ): Promise<User> {
    return this.usersService.assignRole(userId, roleName);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'))
  async deleteUser(@Param('id') id: string) {
    return this.usersService.delete(Number(id));
  }
}

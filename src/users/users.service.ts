import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { Repository, MoreThan } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import * as bcrypt from 'bcrypt';
import { RolesService } from '../roles/roles.service';
import crypto from 'crypto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private rolesService: RolesService,
  ) {}

  async create(createUserDto: CreateUserDto) {
    const role = await this.rolesService.findOneByName('user');
    console.log('service', role);

    const newUser = this.usersRepository.create({
      name: createUserDto.name,
      email: createUserDto.email,
      password: createUserDto.password,
      is_active: true,
      role: role.name,
    });

    return await this.usersRepository.save(newUser);
  }

  async getAll() {
    return await this.usersRepository.find();
  }

  async getById(id: number) {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async updateUser(id: number, updateUserDto: UpdateUserDto) {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    let updatedUser = user;
    if (updateUserDto.password) {
      const hashedPassword = await bcrypt.hash(updateUserDto.password, 10);
      updatedUser = {
        ...user,
        ...updateUserDto,
        password: hashedPassword,
      };
    } else {
      updatedUser = {
        ...user,
        ...updateUserDto,
      };
    }

    return await this.usersRepository.save(updatedUser);
  }

  async assignRole(userId: number, roleName: string): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    const role = await this.rolesService.findOneByName(roleName);
    user.role = role.name;
    return this.usersRepository.save(user);
  }

  async delete(id: number) {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.usersRepository.remove(user);
    return user;
  }

  async findByEmail(email: string) {
    return await this.usersRepository.findOne({ where: { email } });
  }

  async findByResetToken(token: string) {
    // Hash the token using SHA-256
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    // Find the user with the matching hashed reset token
    const user = await this.usersRepository.findOne({
      where: {
        reset_token: hashedToken,
        reset_token_expires: MoreThan(new Date()), // Optional: Check token expiration
      },
    });

    if (!user) {
      throw new Error('Invalid or expired reset token');
    }

    return user;
  }
}

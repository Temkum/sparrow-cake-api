import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from 'src/users/entities/user.entity';
import { instanceToPlain } from 'class-transformer';
import { RolesService } from 'src/roles/roles.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>, // Inject the repository here
    private jwtService: JwtService, // Inject JwtService correctly
    private rolesService: RolesService,
  ) {}

  async register(
    registerDto: RegisterDto,
  ): Promise<{ token: string; user: any }> {
    const { name, email, password } = registerDto;
    // const role = await this.rolesService.findOneByName('usr');

    // console.log('ROLE', role);

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = this.usersRepository.create({
      name,
      email,
      password: hashedPassword,
      role: 'admin',
    });

    await this.usersRepository.save(user);
    const payload = { id: user.id };
    const token = this.jwtService.sign(payload);

    // Exclude the password field from the response
    const userWithoutPassword = instanceToPlain(user);

    return {
      token,
      user: userWithoutPassword,
    };
  }

  async login(loginDto: LoginDto): Promise<{ token: string; user: any }> {
    const { email, password } = loginDto;

    const user = await this.usersRepository.findOne({ where: { email } });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordMatched = await bcrypt.compare(password, user.password);

    if (!isPasswordMatched) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { id: user.id };
    const token = this.jwtService.sign(payload);

    // Exclude the password field from the response
    const userWithoutPassword = instanceToPlain(user);

    return {
      token,
      user: userWithoutPassword,
    };
  }
}

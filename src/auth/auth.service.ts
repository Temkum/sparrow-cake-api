import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import {
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { instanceToPlain } from 'class-transformer';
import { RolesService } from '../roles/roles.service';
import { v4 as uuidv4 } from 'uuid';
import { UsersService } from 'src/users/users.service';
import { MailerService } from '@nestjs-modules/mailer';
import { UpdateUserDto } from 'src/users/dto/update-user.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private jwtService: JwtService,
    private usersService: UsersService,
    private mailerService: MailerService,
    private rolesService: RolesService,
  ) {}

  async register(
    registerDto: RegisterDto,
  ): Promise<{ token: string; user: any }> {
    const { name, email, password } = registerDto;

    // Check if a user with the given email already exists
    const existingUser = await this.usersRepository.findOne({
      where: { email },
    });
    if (existingUser) {
      throw new UnauthorizedException(
        'User with email already exists. Please use another!',
      );
    }

    if (!name || !email || !password) {
      throw new HttpException(
        'Name, email, and password are required fields',
        HttpStatus.BAD_REQUEST,
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = this.usersRepository.create({
      name,
      email,
      password: hashedPassword,
      isActive: true,
      role: 'user', // Set default role
    });

    await this.usersRepository.save(user);
    const payload = { id: user.id, role: user.role };
    const token = this.jwtService.sign(payload);

    // Exclude the password field from the response
    const userWithoutPassword = instanceToPlain(user);

    return {
      token,
      user: userWithoutPassword,
    };
  }

  async signin(loginDto: LoginDto): Promise<{ token: string; user: any }> {
    const { email, password } = loginDto;

    const user = await this.usersRepository.findOne({ where: { email } });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordMatched = await bcrypt.compare(password, user.password);

    if (!isPasswordMatched) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { id: user.id, role: user.role };
    const token = this.jwtService.sign(payload);
    const userRole = await this.rolesService.findOneByName(user.role);

    const userResponse = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: userRole.name,
      isActive: user.isActive,
    };

    return {
      token,
      user: userResponse, // Return the sanitized user object
    };
  }

  async login(loginDto: LoginDto): Promise<{ token: string; user: any }> {
    const { email, password } = loginDto;

    // Step 1: Find the user by email
    const user = await this.usersRepository.findOne({ where: { email } });
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Step 2: Validate the password
    const isPasswordMatched = await bcrypt.compare(password, user.password);
    if (!isPasswordMatched) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Step 3: Check if the user is active
    if (!user.isActive) {
      throw new UnauthorizedException(
        'Account is inactive. Please contact admin.',
      );
    }

    // Step 4: Generate JWT token
    const payload = { id: user.id, role: user.role }; // Include role in the payload
    const token = this.jwtService.sign(payload);
    const userRole = await this.rolesService.findOneByName(user.role);

    // Step 5: Prepare the user object for the response
    const userResponse = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: userRole.name,
      isActive: user.isActive,
    };

    return {
      token,
      user: userResponse, // Return the sanitized user object
    };
  }

  async sendPasswordResetEmail(email: string) {
    const user = await this.usersRepository.findOneBy({ email });
    if (!user) return;

    const token = uuidv4();
    user.reset_token = token;
    user.reset_token_expires = new Date(Date.now() + 3600000); // 1 hour
    await this.usersService.updateUser(user.id, user);

    const resetUrl = `${process.env.CMS_URL}/reset-password/${token}`;
    await this.mailerService.sendMail({
      to: email,
      subject: 'Password Reset',
      template: 'password-reset',
      context: { resetUrl },
    });
  }

  async resetPassword(token: string, newPassword: string) {
    const user = await this.usersService.findByResetToken(token);
    if (!user || user.reset_token_expires < new Date()) {
      throw new Error('Invalid or expired token');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    user.reset_token = null;
    user.reset_token_expires = null;
    await this.usersService.updateUser(user.id, user);
  }

  async generatePasswordResetToken(email: string): Promise<string> {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new HttpException(
        { message: 'We could not find an account with that email address.' },
        HttpStatus.NOT_FOUND,
      );
    }

    const token = this.jwtService.sign(
      { id: user.id, email: user.email },
      { expiresIn: '1h' },
    );

    // Create a new UpdateUserDto object with the required properties
    const updateUserDto: UpdateUserDto = {
      id: user.id,
      name: user.name,
      email: user.email,
      password: user.password,
      role: user.role,
      isActive: user.isActive,
      reset_token: token,
      reset_token_expires: new Date(Date.now() + 3600000), // 1 hour from now
    };

    // Update user with reset token
    await this.usersService.updateUser(user.id, updateUserDto);

    return token;
  }
}

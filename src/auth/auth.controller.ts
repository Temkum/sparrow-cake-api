import {
  Body,
  Controller,
  HttpException,
  HttpStatus,
  Param,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { FirebaseService } from '../firebase/firebase.service';
import { JwtService } from '@nestjs/jwt';
import { EmailService } from 'src/email/email.service';
import { UsersService } from './../users/users.service';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private firebaseService: FirebaseService,
    private jwtService: JwtService,
    private usersService: UsersService,
    private emailService: EmailService,
  ) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  @ApiResponse({
    status: 201,
    description: 'User successfully registered',
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Post('login')
  @ApiOperation({ summary: 'Login user' })
  @ApiResponse({
    status: 200,
    description: 'User successfully logged in',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Post('signup')
  async signUp0(@Body() body: { email: string; password: string }) {
    try {
      const { email, password } = body;

      if (!email || !password) {
        throw new HttpException(
          'Email and password are required',
          HttpStatus.BAD_REQUEST,
        );
      }

      const user = await this.firebaseService.getAuth().createUser({
        email,
        password,
      });

      return { message: 'User created successfully', user };
    } catch (error) {
      console.error('Error creating user:', error);
      throw new HttpException(error.message, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Post('signin')
  async signIn(@Body('email') email: string) {
    try {
      // Verify email and password using Firebase Admin SDK
      const userRecord = await this.firebaseService
        .getAuth()
        .getUserByEmail(email);

      // Verify the password (this is a simplified example; Firebase handles password verification on the client side)
      // In a real-world scenario, the client would handle the email/password login and send the ID token to the backend for verification.

      // Generate a custom token for the user
      const token = await this.firebaseService
        .getAuth()
        .createCustomToken(userRecord.uid);

      return { token };
    } catch (error) {
      console.error(error);
      throw new UnauthorizedException('Invalid email or password');
    }
  }

  @Post('generate-custom-token')
  async generateCustomToken(@Body('uid') uid: string) {
    try {
      const customToken = await this.firebaseService
        .getAuth()
        .createCustomToken(uid);
      return { customToken };
    } catch (error) {
      console.error('Error generating custom token:', error);
      throw new HttpException(
        'Failed to generate custom token',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Post('refresh-token')
  async refreshToken(@Body('token') token: string) {
    try {
      // Verify the old token
      const payload = await this.jwtService.verifyAsync(token);

      // Fetch the user from the database
      const user = await this.usersService.getById(payload.id);
      if (!user) {
        throw new HttpException('User not found', HttpStatus.UNAUTHORIZED);
      }

      // Generate a new token
      const newToken = this.jwtService.sign({ id: user.id, role: user.role });
      return { token: newToken };
    } catch (error) {
      console.error('Error refreshing token:', error);
      throw new HttpException('Invalid token', HttpStatus.UNAUTHORIZED);
    }
  }

  @Post('forgot-password')
  async forgotPassword(@Body('email') email: string) {
    try {
      // Generate a password reset token
      const token = await this.authService.generatePasswordResetToken(email);
      if (!token) {
        throw new HttpException(
          'Failed to generate reset token',
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }

      // Create the reset URL
      const resetUrl = `${process.env.CMS_URL}/reset-password/${token}`;

      // Send the email
      await this.emailService.sendEmailWithApi(email, 'Password Reset', {
        resetUrl,
      });

      return { message: 'Password reset email sent' };
    } catch (error) {
      console.error('Error in forgot password:', error);
      throw new HttpException(error.message, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Post('reset-password/:token')
  async resetPassword(
    @Param('token') token: string,
    @Body('password') password: string,
  ) {
    await this.authService.resetPassword(token, password);
    return { message: 'Password reset successful' };
  }
}

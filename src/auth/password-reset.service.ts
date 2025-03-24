import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as crypto from 'crypto';
import { User } from '../users/entities/user.entity';
import { PasswordResetToken } from './entities/password-reset.entity';

@Injectable()
export class PasswordResetService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(PasswordResetToken)
    private tokenRepository: Repository<PasswordResetToken>,
    private jwtService: JwtService,
  ) {}

  async requestPasswordReset(email: string): Promise<string> {
    const user = await this.userRepository.findOne({ where: { email } });

    if (!user) {
      throw new Error('User not found');
    }

    // Generate token
    const token = crypto.randomBytes(32).toString('hex');
    const hashedToken = await crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    // Remove existing tokens
    await this.tokenRepository.delete({ userId: user.id });

    // Save new token
    await this.tokenRepository.save({
      userId: user.id,
      token: hashedToken,
      createdAt: new Date(),
    });

    // Generate JWT token for email
    const jwtToken = await this.jwtService.signAsync(
      { userId: user.id },
      {
        expiresIn: '1h',
        secret: process.env.JWT_RESET_SECRET,
      },
    );

    return `${process.env.CLIENT_URL}/reset-password/${jwtToken}`;
  }

  async validateToken(token: string): Promise<string> {
    try {
      const decoded = await this.jwtService.verifyAsync(token);
      const passwordResetToken = await this.tokenRepository.findOne({
        where: {
          userId: decoded.userId,
          createdAt: MoreThan(new Date(Date.now() - 3600000)), // Token valid for 1 hour
        },
      });

      if (!passwordResetToken) {
        throw new Error('Invalid or expired token');
      }

      return decoded.userId;
    } catch (error) {
      console.error('Error validating token:', error);
      throw new Error('Invalid or expired token');
    }
  }

  async resetPassword(userId: number, newPassword: string): Promise<void> {
    const hashedPassword = await crypto
      .createHash('sha256')
      .update(newPassword)
      .digest('hex');

    await this.userRepository.update(userId, {
      password: hashedPassword,
    });

    // Remove reset token
    await this.tokenRepository.delete({ userId: userId });
  }
}

import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from 'src/users/entities/user.entity';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private configService: ConfigService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(), // Extract JWT from the Authorization header
      ignoreExpiration: false, // Ensure the token is not expired
      secretOrKey: configService.get<string>('JWT_SECRET'), // Use the JWT secret from environment variables
    });
  }

  // Validate the JWT payload and fetch the user
  async validate(payload: any) {
    const { id } = payload;

    // Find the user by ID from the payload
    const user = await this.usersRepository.findOne({
      where: { id },
    });

    if (!user) {
      console.error('User not found for ID:', id); // Debugging: Log the missing user
      throw new UnauthorizedException(
        'You are not authorized to access this resource.',
      );
    }

    // The user will be attached to the request object
    return user;
  }
}

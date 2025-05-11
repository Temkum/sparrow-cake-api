import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomersService } from './customers.service';
import { CustomersController } from './customers.controller';
import { Customer } from './entities/customer.entity';
import { Review } from '../reviews/entities/review.entity';
import { JwtService } from '@nestjs/jwt';
import { CloudinaryModule } from '../cloudinary/cloudinary.module';

@Module({
  imports: [TypeOrmModule.forFeature([Customer, Review]), CloudinaryModule],
  providers: [CustomersService, JwtService],
  controllers: [CustomersController],
  exports: [CustomersService],
})
export class CustomersModule {}

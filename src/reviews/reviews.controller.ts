import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { ProductsService } from '../products/products.service';
import { User } from '../users/entities/user.entity';
import { AuthGuard } from 'src/auth/auth.guard';
import { JwtStrategy } from 'src/auth/jwt.strategy';

@Controller('reviews')
export class ReviewsController {
  constructor(
    private readonly reviewsService: ReviewsService,
    private readonly productsService: ProductsService,
  ) {}

  // Create a review for a specific product
  @UseGuards(JwtStrategy) // Ensure only authenticated users can submit reviews
  @Post('product/:productId')
  async createReview(
    @Param('productId') productId: number,
    @Body('rating') rating: number,
    @Body('comment') comment: string,
    @Request() req, // Get user info from the request (JWT token)
  ) {
    const user: User = req.user;
    const product = await this.productsService.findOne(productId);
    return this.reviewsService.createReview(rating, comment, user, product);
  }

  // Get all reviews for a specific product
  @Get('product/:productId')
  async getReviews(@Param('productId') productId: number) {
    return this.reviewsService.getReviewsForProduct(productId);
  }

  // get all reviews
  @Get()
  async getAllReviews() {
    return this.reviewsService.findAll();
  }
}

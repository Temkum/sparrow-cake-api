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
import { AuthGuard } from 'src/auth/auth.guard';
import { JwtStrategy } from 'src/auth/jwt.strategy';
import { CreateReviewDto } from './dto/create-review.dto';

@Controller('reviews')
export class ReviewsController {
  constructor(
    private readonly reviewsService: ReviewsService,
    private readonly productsService: ProductsService,
  ) {}

  // Create a review for a specific product
  @UseGuards(JwtStrategy) // Ensure only authenticated users can submit reviews
  @Post()
  async createReview(@Body() createReviewDto: CreateReviewDto, @Request() req) {
    console.log('user', req.user);
    const user = req.user; // The authenticated user
    return this.reviewsService.createReview(createReviewDto, user);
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

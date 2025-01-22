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
import { CreateReviewDto } from './dto/create-review.dto';
import { AuthGuard } from '@nestjs/passport';

@Controller('reviews')
export class ReviewsController {
  constructor(
    private readonly reviewsService: ReviewsService,
    private readonly productsService: ProductsService,
  ) {}

  // Create a review for a specific product
  @UseGuards(AuthGuard('jwt')) // Ensure only authenticated users can submit reviews
  @Post()
  async createReview(
    @Body() createReviewDto: CreateReviewDto,
    @Request() req: any,
  ) {
    console.log('USER', req.user);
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

  // update review
  @UseGuards(AuthGuard('jwt')) // Ensure only authenticated users can update reviews
  @Post(':id')
  async updateReview(
    @Param('id') id: number,
    @Body() updateReviewDto: CreateReviewDto,
  ) {
    return this.reviewsService.updateReview(
      id,
      updateReviewDto.rating,
      updateReviewDto.comment,
    );
  }

  // Delete a review
  @UseGuards(AuthGuard('jwt')) // Ensure only authenticated users can delete reviews
  @Post(':id/delete')
  async deleteReview(@Param('id') id: number) {
    return this.reviewsService.deleteReview(id);
  }

  // Get a review by ID
  @Get(':id')
  async getReviewById(@Param('id') id: number) {
    return this.reviewsService.findOne(id);
  }
}

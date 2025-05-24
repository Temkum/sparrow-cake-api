import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  UseGuards,
  Put,
  Query,
} from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { ProductsService } from '../products/products.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiParam,
} from '@nestjs/swagger';
import { UpdateReviewDto } from './dto/update-review.dto';
import { PaginationDto } from './dto/pagination.dto';

@ApiTags('reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(
    private readonly reviewsService: ReviewsService,
    private readonly productsService: ProductsService,
  ) {}

  // Create a review for a specific product
  @UseGuards(AuthGuard('jwt')) // Ensure only authenticated users can submit reviews
  @Post()
  @ApiOperation({ summary: 'Create a new review' })
  @ApiBody({ type: CreateReviewDto }) // Request body schema
  @ApiResponse({ status: 201, description: 'Review created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async createReview(@Body() createReviewDto: CreateReviewDto) {
    return this.reviewsService.createReview(createReviewDto);
  }

  // Get all reviews for a specific product
  @Get('product/:productId')
  @ApiOperation({ summary: 'Get all reviews for a product' })
  @ApiParam({ name: 'productId', type: 'number' })
  @ApiResponse({
    status: 200,
    description: 'Return all reviews for the product',
  })
  async getReviewsForProduct(
    @Param('productId') productId: number,
    @Query() paginationDto: PaginationDto,
  ) {
    return this.reviewsService.getReviewsForProduct(+productId, paginationDto);
  }

  // get all reviews
  @Get()
  @ApiOperation({ summary: 'Get all reviews' })
  @ApiResponse({ status: 200, description: 'Return all reviews' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 500, description: 'Server error' })
  async getAllReviews(@Query() paginationDto: PaginationDto) {
    try {
      const reviews = await this.reviewsService.findAll(paginationDto);

      return reviews;
    } catch (error) {
      console.error('[ERROR] Failed to fetch reviews:', error);
      throw error;
    }
  }

  // update review
  @UseGuards(AuthGuard('jwt'))
  @Put(':id')
  @ApiOperation({ summary: 'Update a review' })
  @ApiParam({ name: 'id', type: 'number' }) // Parameter description
  @ApiBody({ type: UpdateReviewDto }) // Request body schema
  @ApiResponse({ status: 200, description: 'Review updated successfully' })
  @ApiResponse({ status: 404, description: 'Review not found' })
  async updateReview(
    @Param('id') id: number,
    @Body() updateData: UpdateReviewDto,
  ) {
    return this.reviewsService.updateReview(
      id,
      updateData.rating,
      updateData.comment,
      updateData.display,
      updateData.product_id,
      updateData.customer_id,
    );
  }

  // Delete a review
  @UseGuards(AuthGuard('jwt'))
  @Post(':id/delete')
  @ApiOperation({ summary: 'Delete a review' })
  @ApiParam({ name: 'id', type: 'number' }) // Parameter description
  @ApiResponse({ status: 200, description: 'Review deleted successfully' })
  @ApiResponse({ status: 404, description: 'Review not found' })
  async deleteReview(@Param('id') id: number) {
    return this.reviewsService.deleteReview(id);
  }

  // Get a review by ID
  @Get(':id')
  @ApiOperation({ summary: 'Get a review by ID' }) // Endpoint description
  @ApiParam({ name: 'id', type: 'number' }) // Parameter description
  @ApiResponse({ status: 200, description: 'Return the review' })
  @ApiResponse({ status: 404, description: 'Review not found' })
  async getReviewById(@Param('id') id: number) {
    return this.reviewsService.findOne(id);
  }

  @Get('customer/:customerId')
  @ApiOperation({ summary: 'Get all reviews for a customer' })
  @ApiParam({ name: 'customerId', type: 'number' })
  @ApiResponse({
    status: 200,
    description: 'Return all reviews for the customer',
  })
  async getReviewsForCustomer(
    @Param('customerId') customerId: number,
    @Query() paginationDto: PaginationDto,
  ) {
    return this.reviewsService.getReviewsForCustomer(
      +customerId,
      paginationDto,
    );
  }
}

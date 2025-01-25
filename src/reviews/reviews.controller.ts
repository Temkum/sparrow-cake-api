import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  UseGuards,
  Request,
  Put,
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

@ApiTags('reviews') // Group all review endpoints under a single tag
@Controller('reviews')
export class ReviewsController {
  constructor(
    private readonly reviewsService: ReviewsService,
    private readonly productsService: ProductsService,
  ) {}

  // Create a review for a specific product
  @UseGuards(AuthGuard('jwt')) // Ensure only authenticated users can submit reviews
  @Post()
  @ApiOperation({ summary: 'Create a new review' }) // Endpoint description
  @ApiBody({ type: CreateReviewDto }) // Request body schema
  @ApiResponse({ status: 201, description: 'Review created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async createReview(
    @Body() createReviewDto: CreateReviewDto,
    @Request() req: any,
  ) {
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
  @ApiOperation({ summary: 'Get all reviews' }) // Endpoint description
  @ApiResponse({ status: 200, description: 'Return all reviews' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async getAllReviews() {
    return this.reviewsService.findAll();
  }

  // update review
  @UseGuards(AuthGuard('jwt')) // Ensure only authenticated users can update reviews
  @Put(':id')
  @ApiOperation({ summary: 'Update a review' }) // Endpoint description
  @ApiParam({ name: 'id', type: 'number' }) // Parameter description
  @ApiBody({ type: UpdateReviewDto }) // Request body schema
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
  @ApiOperation({ summary: 'Delete a review' }) // Endpoint description
  @ApiParam({ name: 'id', type: 'number' }) // Parameter description
  @ApiResponse({ status: 200, description: 'Review deleted successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async deleteReview(@Param('id') id: number) {
    return this.reviewsService.deleteReview(id);
  }

  // Get a review by ID
  @Get(':id')
  @ApiOperation({ summary: 'Get a review by ID' }) // Endpoint description
  @ApiParam({ name: 'id', type: 'number' }) // Parameter description
  @ApiResponse({ status: 200, description: 'Return the review' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async getReviewById(@Param('id') id: number) {
    return this.reviewsService.findOne(id);
  }
}

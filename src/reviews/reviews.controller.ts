import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  UseGuards,
  Put,
  Delete,
  Query,
  Logger,
  Request,
  Patch,
  HttpException,
  HttpStatus,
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
  ApiBearerAuth,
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

  // get reviews for the website ui
  @Get('/animated-reviews')
  @ApiOperation({ summary: 'Get all active reviews for the website' })
  @ApiResponse({
    status: 200,
    description: 'Return all active reviews for the website',
  })
  async getWebsiteReviews(@Query('limit') limit: number) {
    try {
      const parsedLimit = limit ? Number(limit) : 30;
      if (isNaN(parsedLimit) || parsedLimit <= 0) {
        throw new HttpException(
          'Invalid limit parameter',
          HttpStatus.BAD_REQUEST,
        );
      }
      return this.reviewsService.getReviewsForUI(parsedLimit);
    } catch (error) {
      Logger.error('[ERROR] Failed to fetch website reviews:', error);
      throw error;
    }
  }

  // Create a review for a specific product
  @UseGuards(AuthGuard('jwt'))
  @Post()
  @ApiBearerAuth() // Add this for Swagger documentation
  @ApiOperation({ summary: 'Create a new review' })
  @ApiBody({ type: CreateReviewDto })
  @ApiResponse({ status: 201, description: 'Review created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createReview(@Body() createReviewDto: CreateReviewDto, @Request() req) {
    try {
      // Extract user ID from JWT token
      const userId = req.user?.id || req.user?.sub;
      Logger.log('Creating review for user:', userId);
      Logger.log('Review data:', createReviewDto);

      if (!userId) {
        throw new Error('User ID not found in token');
      }

      return await this.reviewsService.createReview(createReviewDto, userId);
    } catch (error) {
      Logger.error('[ERROR] Failed to create review:', error);
      throw error;
    }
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
    try {
      const reviews = await this.reviewsService.getReviewsForProduct(
        +productId,
        paginationDto,
      );
      Logger.log('Reviews fetched successfully for product:', productId);
      return reviews;
    } catch (error) {
      Logger.error('[ERROR] Failed to fetch reviews:', error);
      throw error;
    }
  }

  // get all reviews
  @UseGuards(AuthGuard('jwt'))
  @Get()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all reviews' })
  @ApiResponse({ status: 200, description: 'Return all reviews' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 500, description: 'Server error' })
  async getAllReviews(@Query() paginationDto: PaginationDto) {
    try {
      const reviews = await this.reviewsService.findAll(paginationDto);
      Logger.log('All reviews fetched successfully', reviews);
      return reviews;
    } catch (error) {
      Logger.error('[ERROR] Failed to fetch reviews:', error);
      throw error;
    }
  }

  // update review
  @UseGuards(AuthGuard('jwt'))
  @Put(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a review' })
  @ApiParam({ name: 'id', type: 'number' })
  @ApiBody({ type: UpdateReviewDto })
  @ApiResponse({ status: 200, description: 'Review updated successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Not your review' })
  @ApiResponse({ status: 404, description: 'Review not found' })
  async updateReview(
    @Param('id') id: number,
    @Body() updateData: UpdateReviewDto,
    @Request() req,
  ) {
    try {
      const userId = req.user?.id || req.user?.sub;
      Logger.log('Updating review with ID:', id);
      Logger.log('User ID:', userId);
      Logger.log('Review data:', updateData);

      if (!userId) {
        throw new Error('User ID not found in token');
      }

      return await this.reviewsService.updateReview(+id, updateData);
    } catch (error) {
      Logger.error('[ERROR] Failed to update review:', error);
      throw error;
    }
  }

  // Delete a review - Changed from POST to DELETE
  @UseGuards(AuthGuard('jwt'))
  @Delete(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a review' })
  @ApiParam({ name: 'id', type: 'number' })
  @ApiResponse({ status: 200, description: 'Review deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Review not found' })
  async deleteReview(@Param('id') id: number) {
    try {
      Logger.log('Deleting review with ID:', id);

      await this.reviewsService.deleteReview(+id);
      Logger.log('Review deleted successfully');
      return { message: 'Review deleted successfully' };
    } catch (error) {
      Logger.error('[ERROR] Failed to delete review:', error);
      throw error;
    }
  }

  // Get a review by ID
  @UseGuards(AuthGuard('jwt'))
  @Get(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get a review by ID' })
  @ApiParam({ name: 'id', type: 'number' })
  @ApiResponse({ status: 200, description: 'Return the review' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Review not found' })
  async getReviewById(@Param('id') id: number) {
    try {
      const review = await this.reviewsService.findOne(+id);
      Logger.log('Review fetched successfully:', review.id);
      return review;
    } catch (error) {
      Logger.error('[ERROR] Failed to fetch review:', error);
      throw error;
    }
  }

  // Get reviews for the authenticated user
  @UseGuards(AuthGuard('jwt'))
  @Get('my-reviews')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all reviews for the authenticated user' })
  @ApiResponse({
    status: 200,
    description: 'Return all reviews for the authenticated user',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getMyReviews(@Query() paginationDto: PaginationDto, @Request() req) {
    try {
      const userId = req.user?.id || req.user?.sub;
      Logger.log('Fetching reviews for authenticated user:', userId);

      if (!userId) {
        throw new Error('User ID not found in token');
      }

      const reviews = await this.reviewsService.getReviewsForUser(
        userId,
        paginationDto,
      );
      Logger.log('User reviews fetched successfully');
      return reviews;
    } catch (error) {
      Logger.error('[ERROR] Failed to fetch user reviews:', error);
      throw error;
    }
  }

  @UseGuards(AuthGuard('jwt'))
  @Get('customer/:customerId')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all reviews for a customer' })
  @ApiParam({ name: 'customerId', type: 'number' })
  @ApiResponse({
    status: 200,
    description: 'Return all reviews for the customer',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getReviewsForCustomer(
    @Param('customerId') customerId: number,
    @Query() paginationDto: PaginationDto,
  ) {
    try {
      const reviews = await this.reviewsService.getReviewsForCustomer(
        +customerId,
        paginationDto,
      );
      Logger.log('Reviews fetched successfully for customer:', customerId);
      return reviews;
    } catch (error) {
      Logger.error('[ERROR] Failed to fetch reviews:', error);
      throw error;
    }
  }

  // Toggle review display status
  @UseGuards(AuthGuard('jwt'))
  @Patch(':id/display')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle review display status' })
  @ApiParam({ name: 'id', type: 'number' })
  @ApiResponse({ status: 200, description: 'Review display status updated' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Review not found' })
  async toggleReviewDisplay(
    @Param('id') id: number,
    @Body() body: { display: boolean },
  ) {
    try {
      Logger.log(
        'Toggling review display for ID:',
        id,
        'Display:',
        body.display,
      );

      const review = await this.reviewsService.findOne(+id);
      review.display = body.display;
      review.updated_at = new Date();

      const updatedReview = await this.reviewsService.updateReview(+id, {
        display: body.display,
      });
      Logger.log('Review display toggled successfully');
      return updatedReview;
    } catch (error) {
      Logger.error('[ERROR] Failed to toggle review display:', error);
      throw error;
    }
  }

  // Get a product with its reviews
  @Get('/product/:productId')
  @ApiOperation({ summary: 'Get a product with its reviews' })
  @ApiParam({ name: 'productId', type: 'number' })
  @ApiResponse({ status: 200, description: 'Return product with its reviews' })
  async getProductWithReviews(@Param('productId') productId: number) {
    try {
      return await this.reviewsService.getProductWithReviews(+productId);
    } catch (error) {
      Logger.error('[ERROR] Failed to fetch product with reviews:', error);
      throw error;
    }
  }

  // get reviews by category
  @Get('/category/:categoryId')
  @ApiOperation({ summary: 'Get reviews by category' })
  @ApiParam({ name: 'categoryId', type: 'number' })
  @ApiResponse({
    status: 200,
    description: 'Return all reviews for the category',
  })
  async getReviewsByCategory(@Param('categoryId') categoryId: number) {
    try {
      const reviews =
        await this.reviewsService.getProductReviewsByCategory(+categoryId);
      Logger.log('Reviews fetched successfully for category:', categoryId);
      return reviews;
    } catch (error) {
      Logger.error('[ERROR] Failed to fetch reviews by category:', error);
      throw error;
    }
  }
}

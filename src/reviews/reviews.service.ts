import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Review } from './entities/review.entity';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { Product } from '../products/entities/product.entity';
import { Customer } from '../customers/entities/customer.entity';
import { User } from '../users/entities/user.entity'; // Assuming you have a User entity
import { PaginationDto } from './dto/pagination.dto';
import { PaginatedResponse } from './interfaces/paginated-response.interface';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review)
    private reviewsRepository: Repository<Review>,

    @InjectRepository(Product)
    private readonly productsRepository: Repository<Product>,

    @InjectRepository(Customer)
    private readonly customersRepository: Repository<Customer>,

    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async createReview(createReviewDto: CreateReviewDto, userId: number) {
    try {
      // Find the product
      const product = await this.productsRepository.findOne({
        where: { id: createReviewDto.product_id },
      });

      if (!product) {
        throw new NotFoundException('Product not found');
      }

      // Find the user
      const user = await this.usersRepository.findOne({
        where: { id: userId },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      // Find or create customer if customer_id is provided
      let customer = null;
      if (createReviewDto.customer_id) {
        customer = await this.customersRepository.findOne({
          where: { id: createReviewDto.customer_id },
        });

        if (!customer) {
          throw new NotFoundException('Customer not found');
        }
      }

      // Check if user already reviewed this product
      const existingReview = await this.reviewsRepository.findOne({
        where: {
          user: { id: userId },
          product: { id: createReviewDto.product_id },
          is_deleted: false,
        },
      });

      if (existingReview) {
        throw new BadRequestException('You have already reviewed this product');
      }

      // Create the review
      const review = this.reviewsRepository.create({
        rating: createReviewDto.rating,
        comment: createReviewDto.comment,
        display: createReviewDto.display ?? true,
        user,
        product,
        customer,
      });

      const savedReview = await this.reviewsRepository.save(review);

      return savedReview;
    } catch (error) {
      console.error('Error creating review:', error);
      throw error;
    }
  }

  // Get all reviews with pagination
  async findAll(
    paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Review>> {
    try {
      const { page = 1, limit = 10 } = paginationDto;
      const skip = (page - 1) * limit;

      const [reviews, total] = await this.reviewsRepository.findAndCount({
        where: { is_deleted: false },
        relations: ['product', 'user', 'customer'],
        order: { created_at: 'DESC' },
        skip,
        take: limit,
      });

      // Process reviews to include customer data
      const processedReviews = await Promise.all(
        reviews.map(async (review) => {
          if (review.customer?.id) {
            const customer = await this.customersRepository.findOne({
              where: { id: review.customer.id },
            });

            if (customer) {
              const { id, name, email, phone, image_url } = customer;
              review.customer = {
                id,
                name,
                email,
                phone,
                image_url,
              } as Customer;
            }
          }
          return review;
        }),
      );

      return {
        items: processedReviews,
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      console.error('Error fetching reviews:', error);
      throw error;
    }
  }

  // Get reviews for a product with pagination
  async getReviewsForProduct(
    productId: number,
    paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Review>> {
    try {
      const { page = 1, limit = 10 } = paginationDto;
      const skip = (page - 1) * limit;

      const product = await this.productsRepository.findOne({
        where: { id: productId },
      });

      if (!product) {
        throw new NotFoundException('Product not found');
      }

      const [reviews, total] = await this.reviewsRepository.findAndCount({
        where: {
          product: { id: productId },
          is_deleted: false,
          display: true, // Only show reviews that are set to display
        },
        relations: ['product', 'user', 'customer'],
        order: { created_at: 'DESC' },
        skip,
        take: limit,
      });

      const processedReviews = await Promise.all(
        reviews.map(async (review) => {
          if (review.customer?.id) {
            const customer = await this.customersRepository.findOne({
              where: { id: review.customer.id },
            });

            if (customer) {
              const { id, name, email, phone, image_url } = customer;
              review.customer = {
                id,
                name,
                email,
                phone,
                image_url,
              } as Customer;
            }
          }
          return review;
        }),
      );

      return {
        items: processedReviews,
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      console.error('Error fetching reviews for product:', error);
      throw error;
    }
  }

  // Get reviews for a customer with pagination
  async getReviewsForCustomer(
    customerId: number,
    paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Review>> {
    try {
      const { page = 1, limit = 10 } = paginationDto;
      const skip = (page - 1) * limit;

      const customer = await this.customersRepository.findOne({
        where: { id: customerId },
      });

      if (!customer) {
        throw new NotFoundException('Customer not found');
      }

      const [reviews, total] = await this.reviewsRepository.findAndCount({
        where: {
          customer: { id: customerId },
          is_deleted: false,
        },
        relations: ['product', 'user', 'customer'],
        order: { created_at: 'DESC' },
        skip,
        take: limit,
      });

      const simplifiedCustomer = {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        image_url: customer.image_url,
      } as Customer;

      const processedReviews = reviews.map((review) => {
        review.customer = simplifiedCustomer;
        return review;
      });

      return {
        items: processedReviews,
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      console.error('Error fetching reviews for customer:', error);
      throw error;
    }
  }

  // Get reviews for a user with pagination
  async getReviewsForUser(
    userId: number,
    paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Review>> {
    try {
      const { page = 1, limit = 10 } = paginationDto;
      const skip = (page - 1) * limit;

      const user = await this.usersRepository.findOne({
        where: { id: userId },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      const [reviews, total] = await this.reviewsRepository.findAndCount({
        where: {
          user: { id: userId },
          is_deleted: false,
        },
        relations: ['product', 'user', 'customer'],
        order: { created_at: 'DESC' },
        skip,
        take: limit,
      });

      return {
        items: reviews,
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      console.error('Error fetching reviews for user:', error);
      throw error;
    }
  }

  // Update review
  async updateReview(
    id: number,
    updateReviewDto: UpdateReviewDto,
  ): Promise<Review> {
    try {
      // Find the review with relations
      const review = await this.reviewsRepository.findOne({
        where: { id, is_deleted: false },
        relations: ['product', 'customer', 'user'],
      });

      if (!review) {
        throw new NotFoundException('Review not found');
      }

      // Update the review fields
      if (updateReviewDto.rating !== undefined) {
        review.rating = updateReviewDto.rating;
      }
      if (updateReviewDto.comment !== undefined) {
        review.comment = updateReviewDto.comment;
      }
      if (updateReviewDto.display !== undefined) {
        review.display = updateReviewDto.display;
      }

      // Update product if provided
      if (updateReviewDto.product_id) {
        const product = await this.productsRepository.findOne({
          where: { id: updateReviewDto.product_id },
        });
        if (!product) {
          throw new NotFoundException('Product not found');
        }
        review.product = product;
      }

      // Update customer if provided
      if (updateReviewDto.customer_id) {
        const customer = await this.customersRepository.findOne({
          where: { id: updateReviewDto.customer_id },
        });
        if (!customer) {
          throw new NotFoundException('Customer not found');
        }
        review.customer = customer;
      }

      review.is_edited = true;
      review.updated_at = new Date();

      const savedReview = await this.reviewsRepository.save(review);

      return savedReview;
    } catch (error) {
      console.error('Error updating review:', error);
      throw error;
    }
  }

  // Get a specific review
  async findOne(id: number): Promise<Review> {
    try {
      const review = await this.reviewsRepository.findOne({
        where: { id, is_deleted: false },
        relations: ['product', 'user', 'customer'],
      });

      if (!review) {
        throw new NotFoundException('Review not found');
      }

      // Handle customer data
      if (review.customer?.id) {
        const customer = await this.customersRepository.findOne({
          where: { id: review.customer.id },
        });

        if (customer) {
          const { id, name, email, phone, image_url } = customer;
          review.customer = {
            id,
            name,
            email,
            phone,
            image_url,
          } as Customer;
        }
      }

      return review;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      console.error('Error fetching review:', error);
      throw error;
    }
  }

  // Delete a review (soft delete)
  async deleteReview(id: number): Promise<void> {
    try {
      const review = await this.reviewsRepository.findOne({
        where: { id, is_deleted: false },
        relations: ['user'],
      });

      if (!review) {
        throw new NotFoundException('Review not found');
      }

      // For admin functionality, we allow deletion without user ownership check
      // If userId is provided, we can add admin role check here in the future

      review.is_deleted = true;
      review.deleted_at = new Date();
      await this.reviewsRepository.save(review);
    } catch (error) {
      console.error('Error deleting review:', error);
      throw error;
    }
  }
}

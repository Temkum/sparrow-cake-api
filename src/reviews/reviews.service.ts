import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThanOrEqual, Repository, In } from 'typeorm';
import { Review } from './entities/review.entity';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { Product } from '../products/entities/product.entity';
import { Customer } from '../customers/entities/customer.entity';
import { User } from '../users/entities/user.entity';
import { PaginationDto } from './dto/pagination.dto';
import { PaginatedResponse } from './interfaces/paginated-response.interface';
import { Category } from '../categories/entities/category.entity';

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

    @InjectRepository(Category)
    private readonly categoriesRepository: Repository<Category>,
  ) {}

  private async updateProductReviews(): Promise<void> {
    // This method is no longer needed to update the product's reviews field directly,
    // because TypeORM manages the one-to-many relation automatically.
    // If you need to perform any other logic here (e.g., cache, stats), do it here.
    // Otherwise, you can leave this method empty or remove it entirely.
    return;
  }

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

      // Check if user or customer already reviewed this product
      let existingReview = null;
      if (createReviewDto.customer_id && userId) {
        // Check for a review by both this user and customer for this product
        existingReview = await this.reviewsRepository.findOne({
          where: {
            user: { id: userId },
            customer: { id: createReviewDto.customer_id },
            product: { id: createReviewDto.product_id },
            is_deleted: false,
          },
        });
      } else if (createReviewDto.customer_id) {
        // Check for a review by this customer for this product
        existingReview = await this.reviewsRepository.findOne({
          where: {
            customer: { id: createReviewDto.customer_id },
            product: { id: createReviewDto.product_id },
            is_deleted: false,
          },
        });
      } else {
        // Check for a review by this user for this product
        existingReview = await this.reviewsRepository.findOne({
          where: {
            user: { id: userId },
            product: { id: createReviewDto.product_id },
            is_deleted: false,
          },
        });
      }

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

      // Update product's reviews field
      await this.updateProductReviews();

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

      const originalProductId = review.product.id;
      let newProductId = originalProductId;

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
        newProductId = updateReviewDto.product_id;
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

      // Update product reviews for both old and new product (if changed)
      if (originalProductId !== newProductId) {
        await this.updateProductReviews();
        await this.updateProductReviews();
      } else {
        await this.updateProductReviews();
      }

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
          relations: ['product', 'user', 'customer'],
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
        relations: ['user', 'product'],
      });

      if (!review) {
        throw new NotFoundException('Review not found');
      }

      // Soft delete the review
      review.is_deleted = true;
      // Soft delete the review
      review.is_deleted = true;
      review.deleted_at = new Date();
      await this.reviewsRepository.save(review);

      // Update product's reviews field after deletion
      await this.updateProductReviews();
    } catch (error) {
      console.error('Error deleting review:', error);
      throw error;
    }
  }

  /**
   * Hard delete reviews for a product (used when product is deleted)
   * This method handles cascade deletion from product to reviews
   */
  async deleteReviewsForProduct(productId: number): Promise<void> {
    try {
      // Get all reviews for this product
      const reviews = await this.reviewsRepository.find({
        where: { product: { id: productId } },
      });

      if (reviews.length > 0) {
        // Hard delete all reviews for this product
        await this.reviewsRepository.remove(reviews);
      }
    } catch (error) {
      console.error(`Error deleting reviews for product ${productId}:`, error);
      throw error;
    }
  }

  /**
   * Get review statistics for a product
   */
  async getProductReviewStats(productId: number): Promise<{
    totalReviews: number;
    averageRating: number;
    ratingDistribution: { [key: number]: number };
  }> {
    try {
      const reviews = await this.reviewsRepository.find({
        where: {
          product: { id: productId },
          is_deleted: false,
          display: true,
        },
        select: ['rating'],
      });

      const totalReviews = reviews.length;
      const averageRating =
        totalReviews > 0
          ? reviews.reduce((sum, review) => sum + review.rating, 0) /
            totalReviews
          : 0;

      const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      reviews.forEach((review) => {
        ratingDistribution[review.rating]++;
      });

      return {
        totalReviews,
        averageRating: Math.round(averageRating * 100) / 100, // Round to 2 decimal places
        ratingDistribution,
      };
    } catch (error) {
      console.error(
        `Error getting review stats for product ${productId}:`,
        error,
      );
      throw error;
    }
  }

  async getProductWithReviews(productId: number) {
    // Fetch product with its reviews, including user and customer for each review
    const product = await this.productsRepository.findOne({
      where: { id: productId },
      relations: ['reviews', 'reviews.user', 'reviews.customer'],
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    // Optionally filter out deleted reviews
    product.reviews = product.reviews?.filter((r) => !r.is_deleted) || [];
    return product;
  }

  // get all reviews for the website UI
  async getReviewsForUI(limit: number = 30): Promise<Review[]> {
    try {
      const [reviews] = await this.reviewsRepository.findAndCount({
        where: { is_deleted: false, display: true, rating: MoreThanOrEqual(4) },
        relations: ['user', 'customer', 'product'],
        order: { created_at: 'DESC' },
        take: limit,
      });
      return reviews;
    } catch (error) {
      Logger.error('[ERROR] Failed to fetch website reviews:', error);
      throw new HttpException(
        'Failed to fetch reviews for UI',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // get product reviews by category for the website UI
  async getProductReviewsByCategory(
    categoryId: number,
    limit: number = 10,
  ): Promise<Review[]> {
    try {
      // Check if category exists
      const category = await this.categoriesRepository.findOne({
        where: { id: categoryId },
      });
      if (!category) {
        throw new NotFoundException('Category not found');
      }

      // Find all products in this category
      const products = await this.productsRepository.find({
        where: { categories: { id: categoryId } },
        relations: ['categories'],
      });
      if (!products.length) {
        return [];
      }
      const productIds = products.map((p) => p.id);

      // Find all reviews for these products
      const [reviews] = await this.reviewsRepository.findAndCount({
        where: {
          is_deleted: false,
          display: true,
          rating: MoreThanOrEqual(4),
          product: { id: In(productIds) },
        },
        relations: ['user', 'customer', 'product'],
        order: { created_at: 'DESC' },
        take: limit,
      });
      return reviews;
    } catch (error) {
      Logger.error(
        `[ERROR] Failed to fetch reviews for category ${categoryId}:`,
        error,
      );
      throw new HttpException(
        'Failed to fetch reviews for category',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}

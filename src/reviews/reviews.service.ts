import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Review } from './entities/review.entity';
import { CreateReviewDto } from './dto/create-review.dto';
import { Product } from '../products/entities/product.entity';
import { Customer } from '../customers/entities/customer.entity';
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
  ) {}

  async createReview(createReviewDto: CreateReviewDto) {
    // Find the product using the productId from the DTO
    const product = await this.productsRepository.findOne({
      where: { id: createReviewDto.product_id },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Find the customer using the customerId from the DTO
    const customer = await this.customersRepository.findOne({
      where: { id: createReviewDto.customer_id },
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    // Create the review and associate the customer and product
    const review = this.reviewsRepository.create({
      rating: createReviewDto.rating,
      comment: createReviewDto.comment,
      customer, // Associate the review with the customer
      product, // Associate the review with the product
    });

    return this.reviewsRepository.save(review);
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
        data: processedReviews,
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
              const { id, name, email, phone } = customer;
              review.customer = { id, name, email, phone } as Customer;
            }
          }
          return review;
        }),
      );

      return {
        data: processedReviews,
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
        data: processedReviews,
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

  // update review
  async updateReview(
    id: number,
    rating: number,
    comment: string,
    display: boolean,
    product_id: number,
    customer_id: number,
  ): Promise<Review> {
    // Find the review with relations to ensure product and customer are loaded
    const review = await this.reviewsRepository.findOne({
      where: { id },
      relations: ['product', 'customer'],
    });

    if (!review) {
      throw new NotFoundException('Review not found');
    }

    // Update basic properties
    review.rating = rating;
    review.comment = comment;
    review.is_edited = true;
    review.display = display;

    // Create references to product and customer instead of trying to modify them directly
    if (product_id) {
      review.product = { id: product_id } as Product;
    }

    if (customer_id) {
      review.customer = { id: customer_id } as Customer;
    }

    return this.reviewsRepository.save(review);
  }

  // Get a specific review
  async findOne(id: number): Promise<Review> {
    try {
      const review = await this.reviewsRepository.findOne({
        where: { id, is_deleted: false },
        relations: ['product', 'user', 'customer'], // Include customer relation
      });

      if (!review) {
        throw new NotFoundException('Review not found');
      }

      // Handle customer to avoid circular references and ensure data is included
      if (review.customer?.id) {
        // Fetch customer data separately to ensure we have it
        const customer = await this.customersRepository.findOne({
          where: { id: review.customer.id },
        });

        if (customer) {
          // Create a clean customer object with only necessary fields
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
    const review = await this.reviewsRepository.findOne({ where: { id } });
    if (!review) {
      throw new NotFoundException('Review not found');
    }
    review.is_deleted = true;
    review.deleted_at = new Date();
    await this.reviewsRepository.save(review);
  }
}

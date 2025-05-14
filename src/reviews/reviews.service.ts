import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Review } from './entities/review.entity';
import { CreateReviewDto } from './dto/create-review.dto';
import { Product } from '../products/entities/product.entity';
import { Customer } from '../customers/entities/customer.entity';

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

  // Get all reviews for a product
  async getReviewsForProduct(productId: number): Promise<Review[]> {
    try {
      const product = await this.productsRepository.findOne({
        where: { id: productId },
      });

      if (!product) {
        throw new NotFoundException('Product not found');
      }

      const reviews = await this.reviewsRepository.find({
        where: {
          product: { id: productId },
          is_deleted: false,
        },
        relations: ['product', 'user', 'customer'],
        order: { created_at: 'DESC' },
      });

      // Check if there are any reviews
      if (!reviews || reviews.length === 0) {
        return []; // Return empty array if no reviews
      }

      // Process reviews to include customer data
      return Promise.all(
        reviews.map(async (review) => {
          if (review.customer?.id) {
            // Fetch customer data separately to ensure we have it
            const customer = await this.customersRepository.findOne({
              where: { id: review.customer.id },
            });

            if (customer) {
              // Create a clean customer object with only necessary fields
              const { id, name, email, phone } = customer;
              review.customer = { id, name, email, phone } as Customer;
            }
          }
          return review;
        }),
      );
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      console.error('Error fetching reviews for product:', error);
      throw error;
    }
  }

  // Get all reviews for a customer
  async getReviewsForCustomer(customerId: number): Promise<Review[]> {
    try {
      const customer = await this.customersRepository.findOne({
        where: { id: customerId },
      });

      if (!customer) {
        throw new NotFoundException('Customer not found');
      }

      const reviews = await this.reviewsRepository.find({
        where: {
          customer: { id: customerId },
          is_deleted: false,
        },
        relations: ['product', 'user', 'customer'],
        order: { created_at: 'DESC' },
      });

      // Check if there are any reviews
      if (!reviews || reviews.length === 0) {
        return []; // Return empty array if no reviews
      }

      // Add simplified customer info to prevent circular references
      const simplifiedCustomer = {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        image_url: customer.image_url,
      } as Customer;

      // Apply the simplified customer to each review
      return reviews.map((review) => {
        review.customer = simplifiedCustomer;
        return review;
      });
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      console.error('Error fetching reviews for customer:', error);
      throw error;
    }
  }

  // Get all reviews
  async findAll(): Promise<Review[]> {
    try {
      const reviews = await this.reviewsRepository.find({
        where: { is_deleted: false }, // Only fetch non-deleted reviews
        relations: ['product', 'user', 'customer'], // Include all relations
        order: { created_at: 'DESC' }, // Order by newest first
      });

      // Check if there are any reviews
      if (!reviews || reviews.length === 0) {
        return []; // Return empty array if no reviews
      }

      // Process reviews to include customer data explicitly (overriding @Exclude decorator)
      return Promise.all(
        reviews.map(async (review) => {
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
          console.log(typeof review);
          return review;
        }),
      );
    } catch (error) {
      console.error('Error fetching reviews:', error);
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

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
    return this.reviewsRepository.find({
      where: { product: { id: productId } },
      relations: ['customer'], // Include the customer details in the response
    });
  }

  // Get all reviews for a customer
  async getReviewsForCustomer(customerId: number): Promise<Review[]> {
    return this.reviewsRepository.find({
      where: { customer: { id: customerId } },
      relations: ['product'], // Include the product details in the response
    });
  }

  // Get all reviews
  async findAll(): Promise<Review[]> {
    return this.reviewsRepository.find({
      relations: ['customer', 'product'],
    });
  }

  // update review
  async updateReview(
    id: number,
    rating: number,
    comment: string,
  ): Promise<Review> {
    const review = await this.reviewsRepository.findOne({ where: { id } });
    if (!review) {
      throw new NotFoundException('Review not found');
    }
    review.rating = rating;
    review.comment = comment;
    review.is_edited = true;
    return this.reviewsRepository.save(review);
  }

  // Get a specific review
  async findOne(id: number): Promise<Review> {
    const review = await this.reviewsRepository.findOne({
      where: { id },
      relations: ['customer', 'product'],
    });
    if (!review) {
      throw new NotFoundException('Review not found');
    }
    return review;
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

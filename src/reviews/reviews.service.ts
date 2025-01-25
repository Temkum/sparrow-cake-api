import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Review } from './entities/review.entity';
import { User } from 'src/users/entities/user.entity';
import { Product } from 'src/products/entities/product.entity';
import { CreateReviewDto } from './dto/create-review.dto';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review)
    private reviewsRepository: Repository<Review>,

    @InjectRepository(Product)
    private readonly productsRepository: Repository<Product>,
  ) {}

  async createReview(createReviewDto: CreateReviewDto, user: User) {
    // Find the product using the productId from the DTO
    const product = await this.productsRepository.findOne({
      where: { id: createReviewDto.productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Create the review and associate the user and product
    const review = this.reviewsRepository.create({
      rating: createReviewDto.rating,
      comment: createReviewDto.comment,
      user, // Associate the review with the authenticated user
      product, // Associate the review with the product
    });

    return this.reviewsRepository.save(review);
  }

  // Get all reviews for a product
  async getReviewsForProduct(productId: number): Promise<Review[]> {
    return this.reviewsRepository.find({
      where: { product: { id: productId } },
      relations: ['user'], // Include the user details in the response
    });
  }

  // Get all reviews
  async findAll(): Promise<Review[]> {
    return this.reviewsRepository.find();
  }

  // update review
  async updateReview(
    id: number,
    rating: number,
    comment: string,
  ): Promise<Review> {
    const review = await this.reviewsRepository.findOne({ where: { id } });
    review.rating = rating;
    review.comment = comment;
    return this.reviewsRepository.save(review);
  }

  // Get a specific review
  async findOne(id: number): Promise<Review> {
    return this.reviewsRepository.findOne({ where: { id } });
  }

  // Delete a review
  async deleteReview(id: number): Promise<void> {
    await this.reviewsRepository.delete(id);
  }
}

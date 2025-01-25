import { PartialType } from '@nestjs/mapped-types';
import { Review } from '../entities/review.entity';
export class CreateReviewDto extends PartialType(Review) {
  rating: number;
  comment: string;
  productId: number;
  userId: number;
}

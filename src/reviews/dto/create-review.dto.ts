import { PartialType } from '@nestjs/mapped-types';
import { Review } from '../entities/review.entity';
export class CreateReviewDto extends PartialType(Review) {
  rating: number;
  comment: string;
  product_id: number;
  user_id: number;
}

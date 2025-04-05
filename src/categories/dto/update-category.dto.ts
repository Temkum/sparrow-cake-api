import { PartialType } from '@nestjs/mapped-types';
import { CreateCategoryDto } from './create-category.dto';
import { Product } from '../../products/entities/product.entity';

export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {
  id: number;
  name: string;
  description?: string;
  imageUrl?: string | null;
  products?: Product[];
  isActive?: boolean;
  updated_at?: Date;
  created_at?: Date;
  isImageDeleted?: string | boolean;
}

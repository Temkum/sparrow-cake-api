import { PartialType } from '@nestjs/mapped-types';
import { CreateCategoryDto } from './create-category.dto';
import { Product } from 'src/products/entities/product.entity';

export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {
  id: number;
  name: string;
  description?: string;
  imageUrl?: string;
  products?: Product[];
}
